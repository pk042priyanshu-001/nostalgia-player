import { useEffect, useRef } from "react";
import { SLEEP_PRESETS } from "../config";
import { formatCountdown } from "../lib/format";
import { useNow } from "../hooks/useNow";
import { MoonIcon } from "./Icons";

function presetLabel(minutes) {
  if (minutes < 60) return `${minutes} minutes`;
  if (minutes === 60) return "1 hour";
  if (minutes === 90) return "1½ hours";
  return `${minutes / 60} hours`;
}

export function SleepTimerMenu({ sleep, open, onOpenChange, onSelect }) {
  const rootRef = useRef(null);
  const now = useNow(sleep?.kind === "time");
  const remaining = sleep?.kind === "time" ? sleep.endsAt - now : 0;

  // Close when clicking elsewhere or pressing Escape.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) onOpenChange(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") onOpenChange(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onOpenChange]);

  const choose = (option) => {
    onSelect(option);
    onOpenChange(false);
  };

  const badge = sleep?.kind === "time" ? formatCountdown(remaining) : sleep?.kind === "track" ? "1 song" : null;

  return (
    <div className="menu-root" ref={rootRef}>
      <button
        type="button"
        className={`chip ${sleep ? "is-on" : ""}`}
        onClick={() => onOpenChange(!open)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={sleep ? `Sleep timer, ${badge} left` : "Sleep timer"}
        title="Sleep timer (T)"
      >
        <MoonIcon size={17} />
        {badge && <span className="chip-badge">{badge}</span>}
      </button>

      {open && (
        <div className="menu" role="menu" aria-label="Sleep timer">
          <div className="menu-heading">Stop the music after…</div>
          {SLEEP_PRESETS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              role="menuitemradio"
              aria-checked={sleep?.kind === "time" && sleep.minutes === minutes}
              className="menu-item"
              onClick={() => choose(minutes)}
            >
              {presetLabel(minutes)}
            </button>
          ))}
          <button
            type="button"
            role="menuitemradio"
            aria-checked={sleep?.kind === "track"}
            className="menu-item"
            onClick={() => choose("track")}
          >
            End of this song
          </button>
          {sleep && (
            <button type="button" role="menuitem" className="menu-item danger" onClick={() => choose(null)}>
              Turn off timer
            </button>
          )}
          <p className="menu-note">Music fades out gently before stopping.</p>
        </div>
      )}
    </div>
  );
}
