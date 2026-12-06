export function advanceRivalProgress(progress, deltaSeconds, speed, finishProgress) {
  const safeProgress = Number.isFinite(progress) ? Math.max(0, progress) : 0;
  const safeDelta = Number.isFinite(deltaSeconds) ? Math.max(0, deltaSeconds) : 0;
  const safeSpeed = Number.isFinite(speed) ? Math.max(0, speed) : 0;
  const safeFinish = Number.isFinite(finishProgress) ? Math.max(0, finishProgress) : 0;
  const nextProgress = Math.min(safeFinish, safeProgress + safeDelta * safeSpeed);

  return {
    progress: nextProgress,
    finished: nextProgress >= safeFinish
  };
}
