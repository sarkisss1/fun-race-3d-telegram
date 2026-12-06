import test from 'node:test';
import assert from 'node:assert/strict';
import { getFollowCameraPose } from '../src/camera-follow.js';

test('follow camera stays close to the runner instead of drifting farther away', () => {
  const start = getFollowCameraPose({ x: 0, z: 3.2 });
  const halfway = getFollowCameraPose({ x: 0, z: -35.9 });

  assert.ok(Math.abs((start.cameraZ - 3.2) - (halfway.cameraZ - (-35.9))) < 1e-9);
  assert.ok(Math.abs((start.cameraZ - 3.2) - 6.5) < 1e-9);
  assert.ok(Math.abs((halfway.targetZ - (-35.9)) + 4.8) < 1e-9);
});

test('follow camera tracks lane changes while keeping the runner centered', () => {
  const pose = getFollowCameraPose({ x: 2.65, z: -12 });

  assert.equal(pose.cameraX, 2.65 * 0.22);
  assert.equal(pose.targetX, 2.65 * 0.12);
  assert.equal(pose.cameraY, 3.55);
  assert.equal(pose.targetY, 1.05);
});
