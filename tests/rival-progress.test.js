import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceRivalProgress } from '../src/rival-progress.js';

test('rival progress advances by speed and elapsed time', () => {
  assert.deepEqual(advanceRivalProgress(10, 0.5, 8, 76.2), {
    progress: 14,
    finished: false
  });
});

test('rival reaches the finish threshold without overshooting', () => {
  assert.deepEqual(advanceRivalProgress(76, 0.5, 8, 76.2), {
    progress: 76.2,
    finished: true
  });
});

test('already finished rivals stay at the finish', () => {
  assert.deepEqual(advanceRivalProgress(76.2, 0.5, 8, 76.2), {
    progress: 76.2,
    finished: true
  });
});

test('invalid elapsed time cannot move rival backwards or create NaN', () => {
  assert.deepEqual(advanceRivalProgress(10, -1, 8, 76.2), {
    progress: 10,
    finished: false
  });
});
