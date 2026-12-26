import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dexOf, matchPerp, matchSpotPair } from '../lib/coins.js';

const UNIVERSE = [{ name: 'BTC' }, { name: 'kPEPE' }, { name: 'xyz:NVDA' }];
const SPOT_META = {
  tokens: [{ name: 'USDC', index: 0 }, { name: 'PURR', index: 1 }, { name: 'HYPE', index: 150 }],
  universe: [
    { tokens: [1, 0], name: 'PURR/USDC', index: 0 },
    { tokens: [150, 0], name: '@107', index: 107 },
  ],
};

test('matchPerp — returns the exact mixed-case API name', () => {
  assert.equal(matchPerp(UNIVERSE, 'btc'), 'BTC');
  assert.equal(matchPerp(UNIVERSE, 'KPEPE'), 'kPEPE');
  assert.equal(matchPerp(UNIVERSE, 'XYZ:nvda'), 'xyz:NVDA');
  assert.equal(matchPerp(UNIVERSE, 'NOPE'), null);
});

test('matchSpotPair — BASE/QUOTE to API key', () => {
  assert.equal(matchSpotPair(SPOT_META, 'hype/usdc'), '@107');
  assert.equal(matchSpotPair(SPOT_META, 'PURR/USDC'), 'PURR/USDC');
  assert.equal(matchSpotPair(SPOT_META, 'NOPE/USDC'), null);
});

test('dexOf — prefix only for builder perps', () => {
  assert.equal(dexOf('XYZ:NVDA'), 'xyz');
  assert.equal(dexOf('BTC'), '');
  assert.equal(dexOf(undefined), '');
});
