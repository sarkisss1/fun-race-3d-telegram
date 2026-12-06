export function getFrameDeltaSeconds(timeMs, previousTimeMs, maxDeltaSeconds = 0.2) {
  const elapsedSeconds = (timeMs - previousTimeMs) / 1000;
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return 0;
  return Math.min(elapsedSeconds, maxDeltaSeconds);
}
