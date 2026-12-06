import test from 'node:test';
import assert from 'node:assert/strict';
import { getRaceResult } from '../src/race-results.js';

test('race place is based on finish time, not participant array order', () => {
  const finishers = [
    { runnerId: 'player', timeMs: 2400 },
    { runnerId: 'rival-1', timeMs: 1200 },
    { runnerId: 'rival-2', timeMs: 1800 }
  ];

  assert.deepEqual(getRaceResult(finishers, 'player'), {
    place: 3,
    timeMs: 2400
  });
});

test('finishers within one millisecond share a place', () => {
  const finishers = [
    { runnerId: 'rival-1', timeMs: 1200 },
    { runnerId: 'player', timeMs: 1200.5 },
    { runnerId: 'rival-2', timeMs: 1800 }
  ];

  assert.deepEqual(getRaceResult(finishers, 'player'), {
    place: 1,
    timeMs: 1200.5
  });
  assert.deepEqual(getRaceResult(finishers, 'rival-2'), {
    place: 3,
    timeMs: 1800
  });
});

test('unfinished participants have no race result', () => {
  assert.equal(getRaceResult([{ runnerId: 'rival-1', timeMs: 1200 }], 'player'), null);
});
