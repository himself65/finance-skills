/**
 * hyperliquid markets — perpetual markets table via `metaAndAssetCtxs`.
 * Mark/oracle price, 24h change, funding (hourly + annualized), open interest,
 * and 24h notional volume for every listed perp. `--dex` selects a builder-
 * deployed (HIP-3) perp dex; those coins are named "<dex>:<COIN>".
 */

import { cli, Strategy } from '@jackwener/opencli/registry';
import { infoFetch } from './lib/api.js';
import { assertDex, dexOf } from './lib/coins.js';
import { normalizePerpMarkets } from './lib/markets.js';

const SORT_FIELDS = ['dayNtlVlm', 'change24hPct', 'fundingAprPct', 'fundingHrPct', 'openInterest', 'oiNotional', 'markPx', 'coin'];

cli({
  site: 'hyperliquid',
  name: 'markets',
  description: 'Perpetual markets — mark/oracle price, 24h change, funding (hourly + APR), open interest, 24h volume',
  access: 'read',
  strategy: Strategy.PUBLIC,
  browser: false,
  args: [
    { name: 'coin', help: 'Filter to one coin (e.g. BTC, xyz:NVDA). Omit for all perps.' },
    { name: 'dex', help: 'Builder-deployed perp dex (e.g. xyz for stock/index/commodity perps). Omit for the main dex.' },
    { name: 'sort', default: 'dayNtlVlm', choices: SORT_FIELDS, help: 'Sort field (desc, except coin = asc)' },
    { name: 'limit', type: 'int', help: 'Max rows after sort (omit for all)' },
    { name: 'include-delisted', type: 'boolean', default: false, help: 'Include delisted markets' },
  ],
  columns: ['coin', 'markPx', 'midPx', 'oraclePx', 'change24hPct', 'fundingHrPct', 'fundingAprPct', 'openInterest', 'oiNotional', 'dayNtlVlm', 'premiumPct', 'maxLeverage'],
  func: async (args) => {
    const dex = args.dex ? String(args.dex).toLowerCase().trim() : dexOf(args.coin);
    if (dex) await assertDex(dex);
    const [meta, ctxs] = await infoFetch(dex ? { type: 'metaAndAssetCtxs', dex } : { type: 'metaAndAssetCtxs' });
    let rows = normalizePerpMarkets(meta, ctxs);
    if (!args['include-delisted']) rows = rows.filter((r) => !r.delisted);

    if (args.coin) {
      const name = String(args.coin).trim();
      const c = (dex && !name.includes(':') ? `${dex}:${name}` : name).toUpperCase();
      rows = rows.filter((r) => r.coin.toUpperCase() === c);
      if (rows.length === 0) throw new Error(`No perp market for coin "${args.coin}" — check the symbol.`);
    }

    const sortKey = String(args.sort || 'dayNtlVlm');
    if (sortKey === 'coin') {
      rows.sort((a, b) => String(a.coin).localeCompare(String(b.coin)));
    } else {
      rows.sort((a, b) => (b[sortKey] ?? -Infinity) - (a[sortKey] ?? -Infinity));
    }

    const limit = Number(args.limit);
    if (Number.isFinite(limit) && limit > 0) rows = rows.slice(0, limit);

    // Drop internal-only fields from the emitted rows.
    return rows.map(({ delisted, prevDayPx, ...rest }) => rest);
  },
});
