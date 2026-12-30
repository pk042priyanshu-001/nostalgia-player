import { useEffect, useRef } from "react";

/** Leave keys alone while the user is typing or adjusting a form control. */
function shouldIgnore(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  if (target.tagName === "TEXTAREA" || target.tagName === "SELECT") return true;
  if (target.tagName === "INPUT") {
    // Sliders keep their arrow keys, but Space still plays/pauses.
    return !(target.type === "range" && event.key === " ");
  }
  return false;
}

/**
 * `bindings` maps a key (as in KeyboardEvent.key, lower-cased for letters,
 * optionally prefixed with "shift+") to a handler.
 */
export function useKeyboardShortcuts(bindings) {
  const latest = useRef(bindings);
  useEffect(() => {
    latest.current = bindings;
  });

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (shouldIgnore(event)) return;
      // Note: Space is a global play/pause (like most music players), so it
      // won't press a focused button; Enter still does.

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const combo = event.shiftKey && key !== "?" ? `shift+${key}` : key;
      const handler = latest.current[combo] ?? latest.current[key];
      if (!handler) return;

      // Never block Escape's default: that's what closes native <dialog>s.
      if (event.key !== "Escape") event.preventDefault();
      handler(event);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
