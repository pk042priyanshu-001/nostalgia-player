import { useEffect, useState } from "react";
import { formatTime } from "../lib/format";

const POLL_MS = 250;

/**
 * Seek bar. Reads time straight from the controller on a timer so the rest
 * of the app doesn't re-render four times a second.
 */
export function ProgressBar({ controller, trackId, isPlaying, disabled }) {
  const [times, setTimes] = useState({ current: 0, duration: 0, buffered: 0 });
  const [dragValue, setDragValue] = useState(null);

  useEffect(() => {
    const read = () =>
      setTimes({
        current: controller.getCurrentTime(),
        duration: controller.getDuration(),
        buffered: controller.getBufferedFraction(),
      });

    read();
    // Keep polling briefly after pausing/track changes so duration fills in.
    const id = setInterval(read, isPlaying ? POLL_MS : POLL_MS * 4);
    return () => clearInterval(id);
  }, [controller, trackId, isPlaying]);

  const duration = times.duration;
  const shown = dragValue ?? Math.min(times.current, duration || times.current);
  const percent = duration ? (shown / duration) * 100 : 0;

  const commit = () => {
    if (dragValue == null) return;
    controller.seek(dragValue);
    setTimes((t) => ({ ...t, current: dragValue }));
    setDragValue(null);
  };

  return (
    <div className="progress">
      <span className="progress-time">{formatTime(shown)}</span>
      <input
        className="progress-range"
        type="range"
        min={0}
        max={duration || 1}
        step={1}
        value={shown}
        disabled={disabled || !duration}
        aria-label="Seek"
        aria-valuetext={`${formatTime(shown)} of ${formatTime(duration)}`}
        style={{ "--progress": `${percent}%`, "--buffered": `${times.buffered * 100}%` }}
        onChange={(e) => setDragValue(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <span className="progress-time">{duration ? formatTime(duration) : "--:--"}</span>
    </div>
  );
}
