import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextFundingAfter, normalizeFundingHistory, normalizePredictedFundings } from '../lib/funding.js';

// Shape captured live from fundingHistory.
const HISTORY = [
  { coin: 'BTC', fundingRate: '0.0000125', premium: '-0.0003305881', time: 1780808400000 },
  { coin: 'BTC', fundingRate: '0.0000125', premium: '-0.0003786101', time: 1780812000055 },
];

test('normalizeFundingHistory — rate %, APR, premium %', () => {
  const rows = normalizeFundingHistory(HISTORY);
  assert.equal(rows.length, 2);
  const r = rows[0];
  assert.equal(r.coin, 'BTC');
  assert.equal(r.fundingRatePct.toFixed(5), '0.00125'); // 0.0000125 * 100
  assert.equal(r.fundingAprPct.toFixed(4), '10.9500'); // 0.0000125 * 24 * 365 * 100
  assert.equal(r.premiumPct.toFixed(6), '-0.033059');
  assert.ok(r.time.startsWith('2026-'));
});

// Shape captured live from predictedFundings.
const PREDICTED = [
  ['0G', [
    ['BinPerp', { fundingRate: '-0.00004554', nextFundingTime: 1780819200000, fundingIntervalHours: 4 }],
    ['HlPerp', { fundingRate: '-0.0000397323', nextFundingTime: 1780812000000, fundingIntervalHours: 1 }],
    ['BybitPerp', { fundingRate: '0.00005', nextFundingTime: 1780819200000, fundingIntervalHours: 4 }],
  ]],
  ['BTC', [
    ['HlPerp', { fundingRate: '0.0000125', nextFundingTime: 1780812000000, fundingIntervalHours: 1 }],
  ]],
];

test('normalizePredictedFundings — pivots to per-coin APR + spreads', () => {
  const rows = normalizePredictedFundings(PREDICTED, undefined, 1780812000000 - 1);
  const og = rows.find((r) => r.coin === '0G');
  // HL hourly: -0.0000397323 * 24 * 365 * 100
  assert.equal(og.hlAprPct.toFixed(2), (-0.0000397323 * 24 * 365 * 100).toFixed(2));
  // Binance 4h: -0.00004554 / 4 * 24 * 365 * 100
  assert.equal(og.binanceAprPct.toFixed(2), (-0.00004554 / 4 * 24 * 365 * 100).toFixed(2));
  assert.equal(og.bybitAprPct.toFixed(2), (0.00005 / 4 * 24 * 365 * 100).toFixed(2));
  // Spread = HL APR − Binance APR
  assert.equal(og.hlVsBinancePct.toFixed(4), (og.hlAprPct - og.binanceAprPct).toFixed(4));
  assert.equal(og.nextHlFunding, new Date(1780812000000).toISOString());
});

test('nextFundingAfter — rolls a past mark forward to the next interval', () => {
  const t = 1780812000000;
  const h = 3_600_000;
  assert.equal(nextFundingAfter(t, 1, t - 1), t);
  assert.equal(nextFundingAfter(t, 1, t), t + h);
  assert.equal(nextFundingAfter(t, 4, t + 5 * h), t + 8 * h);
  assert.equal(nextFundingAfter(null, 1, t), null);
});

test('normalizePredictedFundings — missing venues yield null legs/spreads', () => {
  const rows = normalizePredictedFundings(PREDICTED);
  const btc = rows.find((r) => r.coin === 'BTC');
  assert.ok(btc.hlAprPct != null);
  assert.equal(btc.binanceAprPct, null);
  assert.equal(btc.bybitAprPct, null);
  assert.equal(btc.hlVsBinancePct, null);
  assert.equal(btc.hlVsBybitPct, null);
});

test('normalizePredictedFundings — coin filter (exact, case-insensitive)', () => {
  const rows = normalizePredictedFundings(PREDICTED, 'btc');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].coin, 'BTC');
});

test('normalizePredictedFundings — a leg without an interval is missing data, not 0%', () => {
  const [row] = normalizePredictedFundings([
    ['OLD', [
      ['BinPerp', { fundingRate: '0.0', nextFundingTime: 0 }],
      ['HlPerp', { fundingRate: '0.0000125', fundingIntervalHours: 1, nextFundingTime: 0 }],
    ]],
  ]);
  assert.equal(row.binanceAprPct, null);
  assert.equal(row.hlVsBinancePct, null);
  assert.ok(Math.abs(row.hlAprPct - 10.95) < 1e-9);
});
