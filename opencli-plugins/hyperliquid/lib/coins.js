/**
 * Resolve user-typed symbols to the exact, case-sensitive coin keys the info
 * API expects. A wrong key only gets an opaque "500: null" from the API.
 *
 *   btc         → BTC          perp on the main dex
 *   KPEPE       → kPEPE        k-prefixed (per-1000) perps are mixed case
 *   xyz:nvda    → xyz:NVDA     builder-deployed (HIP-3) perp on dex "xyz"
 *   HYPE/USDC   → @107         spot pair
 *   @107, #1000 → unchanged    raw API keys
 */

import { infoFetch } from './api.js';

/** Dex prefix of a builder perp ("xyz:NVDA" → "xyz"), else ''. */
export function dexOf(input) {
  const s = String(input ?? '').trim();
  return s.includes(':') ? s.split(':', 1)[0].toLowerCase() : '';
}

/** Case-insensitive lookup in a perp universe; returns the exact name or null. */
export function matchPerp(universe, input) {
  const want = String(input).trim().toUpperCase();
  return (universe ?? []).find((u) => u.name.toUpperCase() === want)?.name ?? null;
}

/** Case-insensitive BASE/QUOTE lookup in `spotMeta`; returns the API key or null. */
export function matchSpotPair(spotMeta, input) {
  const want = String(input).trim().toUpperCase();
  const names = new Map((spotMeta?.tokens ?? []).map((t) => [t.index, t.name]));
  const hit = (spotMeta?.universe ?? []).find(
    (u) => u.name.toUpperCase() === want || (u.tokens ?? []).map((i) => names.get(i)).join('/').toUpperCase() === want,
  );
  return hit?.name ?? null;
}

/** Resolve any supported symbol form to its API key, or throw a readable error. */
export async function resolveCoin(input) {
  const s = String(input ?? '').trim();
  if (/^[@#]/.test(s)) return s;
  if (s.includes('/')) {
    const key = matchSpotPair(await infoFetch({ type: 'spotMeta' }), s);
    if (!key) throw new Error(`No spot pair "${s}". List pairs with: opencli hyperliquid spot-markets`);
    return key;
  }
  const dex = dexOf(s);
  if (dex) await assertDex(dex);
  const meta = await infoFetch(dex ? { type: 'meta', dex } : { type: 'meta' });
  const key = matchPerp(meta.universe, s);
  if (!key) throw new Error(`No perp market for coin "${s}"${dex ? ` on dex "${dex}"` : ''} — check the symbol.`);
  return key;
}

/** Throw an error naming the builder dexes that do exist unless `dex` is one. */
export async function assertDex(dex) {
  const names = ((await infoFetch({ type: 'perpDexs' })) ?? []).filter(Boolean).map((d) => d.name);
  if (!names.includes(dex)) throw new Error(`Unknown perp dex "${dex}". Builder dexes: ${names.join(', ')}`);
}
