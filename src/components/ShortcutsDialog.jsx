import { useEffect, useRef } from "react";
import { CloseIcon } from "./Icons";

const SHORTCUTS = [
  [["Space", "K"], "Play / pause"],
  [["N", "Shift →"], "Next song"],
  [["P", "Shift ←"], "Previous song"],
  [["←", "→"], "Rewind / forward 10 s"],
  [["↑", "↓"], "Volume up / down"],
  [["M"], "Mute"],
  [["S"], "Shuffle"],
  [["R"], "Repeat: off → all → one"],
  [["Q"], "Queue"],
  [["T"], "Sleep timer"],
  [["W"], "Wallpaper"],
  [["F"], "Fullscreen"],
  [["?"], "This help"],
];

/** Uses the native <dialog> element for focus trapping and Escape-to-close. */
export function ShortcutsDialog({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // backdrop click
      }}
      aria-labelledby="shortcuts-title"
    >
      <div className="dialog-header">
        <h2 id="shortcuts-title">Keyboard shortcuts</h2>
        <button type="button" className="icon-button small" onClick={onClose} aria-label="Close">
          <CloseIcon size={18} />
        </button>
      </div>
      <dl className="shortcut-list">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={label} className="shortcut-row">
            <dt>
              {keys.map((key) => (
                <kbd key={key}>{key}</kbd>
              ))}
            </dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
    </dialog>
  );
}
