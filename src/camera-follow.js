// Camera framing for a close third-person runner view.
export function getFollowCameraPose(position) {
  const x = Number(position.x) || 0;
  const z = Number(position.z) || 0;

  return {
    cameraX: x * 0.22,
    cameraY: 3.55,
    cameraZ: z + 6.5,
    targetX: x * 0.12,
    targetY: 1.05,
    targetZ: z - 4.8
  };
}
