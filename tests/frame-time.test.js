import test from 'node:test';
import assert from 'node:assert/strict';
import { getFrameDeltaSeconds } from '../src/frame-time.js';

test('preserves elapsed time on low but responsive frame rates', () => {
  assert.equal(getFrameDeltaSeconds(1000 / 15, 0), (1000 / 15) / 1000);
});

test('preserves elapsed time at five frames per second', () => {
  assert.equal(getFrameDeltaSeconds(200, 0), 0.2);
});

test('caps long pauses so resuming does not teleport the player', () => {
  assert.equal(getFrameDeltaSeconds(500, 0), 0.2);
});

test('ignores invalid or backwards frame timestamps', () => {
  assert.equal(getFrameDeltaSeconds(100, 100), 0);
  assert.equal(getFrameDeltaSeconds(90, 100), 0);
});
