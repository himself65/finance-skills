/**
 * Market normalizers for Hyperliquid perp/spot metadata + asset contexts.
 *
 * Both `metaAndAssetCtxs` and `spotMetaAndAssetCtxs` return a [meta, ctxs]
 * 2-tuple. Perp `meta.universe[i]` and `ctxs[i]` are parallel arrays: zip by
 * index. Spot arrays are NOT parallel (pair indexes have gaps and ctxs also
 * carries outcome markets): join spot rows on `ctx.coin === universe.name`.
 */

import { num, pctChange, fundingToApr } from './api.js';

/**
 * Zip perp `meta.universe[]` with `ctxs[]` into one normalized row per market.
 * @param {{universe: Array<{name:string,maxLeverage?:number,isDelisted?:boolean}>}} meta
 * @param {Array<object>} ctxs
 */
export function normalizePerpMarkets(meta, ctxs) {
  const universe = meta?.universe ?? [];
  return universe.map((u, i) => {
    const c = ctxs?.[i] ?? {};
    const markPx = num(c.markPx);
    const funding = num(c.funding);
    const oi = num(c.openInterest);
    const premium = num(c.premium);
    return {
      coin: u.name,
      markPx,
      midPx: num(c.midPx),
      oraclePx: num(c.oraclePx),
      prevDayPx: num(c.prevDayPx),
      change24hPct: pctChange(c.markPx, c.prevDayPx),
      fundingHrPct: funding == null ? null : funding * 100,
      fundingAprPct: fundingToApr(c.funding, 1),
      openInterest: oi,
      oiNotional: oi != null && markPx != null ? oi * markPx : null,
      dayNtlVlm: num(c.dayNtlVlm),
      premiumPct: premium == null ? null : premium * 100,
      maxLeverage: u.maxLeverage ?? null,
      delisted: u.isDelisted === true,
    };
  });
}

/**
 * Join spot `meta.universe[]` with `ctxs[]` on the API coin key, one normalized
 * row per pair. `pair` is the readable BASE/QUOTE name from `meta.tokens[]`
 * (universe.tokens = [base, quote]); `coin` is the API key (e.g. "@107").
 */
export function normalizeSpotMarkets(spotMeta, ctxs) {
  const universe = spotMeta?.universe ?? [];
  const tokens = spotMeta?.tokens ?? [];
  const tokenName = (idx) => tokens.find((t) => t.index === idx)?.name ?? `#${idx}`;
  const ctxByCoin = new Map((ctxs ?? []).map((c) => [c.coin, c]));
  return universe.map((u) => {
    const c = ctxByCoin.get(u.name) ?? {};
    const markPx = num(c.markPx);
    const supply = num(c.circulatingSupply);
    return {
      pair: Array.isArray(u.tokens) ? `${tokenName(u.tokens[0])}/${tokenName(u.tokens[1])}` : u.name,
      coin: u.name,
      base: Array.isArray(u.tokens) ? tokenName(u.tokens[0]) : null,
      markPx,
      midPx: num(c.midPx),
      prevDayPx: num(c.prevDayPx),
      change24hPct: pctChange(c.markPx, c.prevDayPx),
      dayNtlVlm: num(c.dayNtlVlm),
      circulatingSupply: supply,
      marketCap: markPx != null && supply != null ? markPx * supply : null,
      canonical: u.isCanonical === true,
    };
  });
}

/**
 * Resolve `allMids` keys to display names.
 *
 * allMids keys come in three forms:
 *   - perp coin name + canonical spot pair name → already friendly, passed through
 *   - "@<index>"  → a non-canonical spot pair; resolved to "BASE/QUOTE" via tokens
 *   - "#<n>"      → one side of an outcome (prediction) market; passed through as-is
 *
 * @param {Record<string,string>} allMids
 * @param {object} spotMeta  result of `spotMeta` (universe + tokens)
 * @param {string} [coinFilter]  case-insensitive substring filter
 */
export function resolveMids(allMids, spotMeta, coinFilter) {
  const tokens = spotMeta?.tokens ?? [];
  const tokenName = (idx) => tokens.find((t) => t.index === idx)?.name ?? `#${idx}`;
  const nameByKey = new Map();
  for (const u of spotMeta?.universe ?? []) {
    if (Array.isArray(u.tokens) && u.tokens.length === 2) {
      nameByKey.set(`@${u.index}`, `${tokenName(u.tokens[0])}/${tokenName(u.tokens[1])}`);
    }
  }
  const filter = coinFilter ? String(coinFilter).toUpperCase() : null;
  const rows = [];
  for (const [key, px] of Object.entries(allMids ?? {})) {
    const coin = nameByKey.get(key) ?? key;
    if (filter && !coin.toUpperCase().includes(filter)) continue;
    rows.push({ coin, mid: num(px) });
  }
  return rows;
}
