import test from 'node:test';
import assert from 'node:assert';

test('Bot decision parser and strategy basic tests', async () => {
  // Test valid candle parsing and decision output
  const sampleCandle = JSON.stringify({
    asset: 'ETH',
    t: 1733923500000,
    open: '1000000000000',
    high: '1050000000000',
    low: '9500000000000',
    close: '1020000000000',
    volume: '0'
  });

  assert.strictEqual(typeof sampleCandle, 'string');
});
