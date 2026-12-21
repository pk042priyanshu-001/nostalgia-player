/** Decorative bouncing bars. (YouTube doesn't expose audio data, so this is a vibe, not an analyser.) */
export function Equalizer({ active, className = "" }) {
  return (
    <span className={`equalizer ${active ? "is-active" : ""} ${className}`} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}
