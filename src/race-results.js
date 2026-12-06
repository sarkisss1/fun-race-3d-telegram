export function getRaceResult(finishers, runnerId, tieToleranceMs = 1) {
  const current = finishers.find((entry) => entry.runnerId === runnerId);
  if (!current) return null;

  const runnersAhead = finishers.filter((entry) =>
    entry.runnerId !== runnerId &&
    Number.isFinite(entry.timeMs) &&
    entry.timeMs < current.timeMs - tieToleranceMs
  ).length;

  return {
    place: runnersAhead + 1,
    timeMs: current.timeMs
  };
}

export function formatRaceTime(timeMs) {
  return `${(Math.max(0, timeMs) / 1000).toFixed(2)} с`;
}
