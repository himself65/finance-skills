/**
 * Funding normalizers: historical funding (`fundingHistory`) and the
 * cross-venue predicted-funding screen (`predictedFundings`).
 */

import { num, isoTime, fundingToApr } from './api.js';

/** One row per historical hourly funding print for a coin. */
export function normalizeFundingHistory(rows) {
  return (rows ?? []).map((r) => {
    const rate = num(r.fundingRate);
    const premium = num(r.premium);
    return {
      coin: r.coin,
      fundingRatePct: rate == null ? null : rate * 100,
      fundingAprPct: fundingToApr(r.fundingRate, 1),
      premiumPct: premium == null ? null : premium * 100,
      time: isoTime(r.time),
    };
  });
}

/**
 * First funding time after `now`. The API reports HL's most recent hour mark as
 * `nextFundingTime`, i.e. a time that has already passed.
 */
export function nextFundingAfter(ms, intervalHours, now) {
  const t = num(ms);
  if (t == null || t > now) return t;
  const step = (num(intervalHours) || 1) * 3_600_000;
  return t + (Math.floor((now - t) / step) + 1) * step;
}

const VENUE_KEYS = { HlPerp: 'hl', BinPerp: 'binance', BybitPerp: 'bybit' };

/**
 * Pivot `predictedFundings` into one row per coin with each venue's funding
 * normalized to APR %, plus HL-vs-venue spreads — a funding-arb screen.
 *
 * Wire shape:
 *   [ [coin, [ [venueName, {fundingRate, fundingIntervalHours, nextFundingTime}], ... ]], ... ]
 *
 * Venue funding intervals differ (HL hourly, Binance/Bybit 1h, 4h or 8h by coin), so
 * each leg is annualized with its own `fundingIntervalHours`.
 *
 * @param {Array} data
 * @param {string} [coinFilter]  exact (case-insensitive) coin match
 * @param {number} [now]  epoch ms, used to roll a past `nextFundingTime` forward
 */
export function normalizePredictedFundings(data, coinFilter, now = Date.now()) {
  const filter = coinFilter ? String(coinFilter).toUpperCase() : null;
  const rows = [];
  for (const entry of data ?? []) {
    const coin = entry?.[0];
    if (filter && String(coin).toUpperCase() !== filter) continue;
    const apr = {};
    let nextHl = null;
    for (const [vName, v] of entry?.[1] ?? []) {
      const key = VENUE_KEYS[vName];
      // Delisted Binance contracts come back as rate 0 with no interval: no data, not 0%.
      if (!key || v?.fundingIntervalHours == null) continue;
      apr[key] = fundingToApr(v.fundingRate, v.fundingIntervalHours);
      if (key === 'hl') nextHl = nextFundingAfter(v.nextFundingTime, v.fundingIntervalHours, now);
    }
    const hl = apr.hl ?? null;
    rows.push({
      coin,
      hlAprPct: hl,
      binanceAprPct: apr.binance ?? null,
      bybitAprPct: apr.bybit ?? null,
      hlVsBinancePct: hl != null && apr.binance != null ? hl - apr.binance : null,
      hlVsBybitPct: hl != null && apr.bybit != null ? hl - apr.bybit : null,
      nextHlFunding: isoTime(nextHl),
    });
  }
  return rows;
}
