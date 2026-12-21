/**
 * Formats a number of seconds as m:ss (or h:mm:ss for long tracks).
 * Invalid or negative input renders as 0:00.
 */
export function formatTime(totalSeconds) {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? totalSeconds : 0;
  const s = Math.floor(safe);
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = String(s % 60).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`;
  }
  return `${minutes}:${seconds}`;
}

/** Formats a countdown in milliseconds, e.g. for the sleep timer badge. */
export function formatCountdown(ms) {
  return formatTime(Math.ceil(Math.max(0, ms) / 1000));
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
