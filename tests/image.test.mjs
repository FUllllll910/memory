import { test } from 'node:test';
import assert from 'node:assert/strict';
import { enhanceScanPixels } from '../src/app/lib/image.ts';

test('tight crops of uniform light paper or color keep their brightness and color', () => {
  for (const color of [[255, 255, 255], [191, 214, 196], [230, 190, 180]]) {
    const data = Uint8ClampedArray.from(Array.from({ length: 100 }, () => [...color, 255]).flat());
    enhanceScanPixels(data);
    for (let channel = 0; channel < 3; channel++) assert.ok(Math.abs(data[channel] - color[channel]) < 35);
    assert.equal(data[3], 255);
  }
});
test('black text remains distinct from light paper', () => {
  const data = Uint8ClampedArray.from(Array.from({ length: 100 }, (_, i) => i < 5 ? [30, 30, 30, 255] : [238, 235, 228, 255]).flat());
  enhanceScanPixels(data);
  assert.ok(data[0] < 45);
  assert.ok(data[20] > 220);
});
