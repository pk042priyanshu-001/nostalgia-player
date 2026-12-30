import { useEffect, useRef } from "react";
import { WALLPAPERS } from "../wallpapers";
import { CloseIcon, ExternalIcon } from "./Icons";

/** Gallery of wallpapers in a native <dialog> (focus trap and Escape for free). */
export function WallpaperPicker({ open, onClose, currentId, loadingId, onChoose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Move focus to the selected wallpaper when the gallery opens.
  useEffect(() => {
    if (open) ref.current?.querySelector('[aria-checked="true"]')?.focus();
  }, [open]);

  const current = WALLPAPERS.find((w) => w.id === currentId) ?? WALLPAPERS[0];

  return (
    <dialog
      ref={ref}
      className="dialog wallpaper-dialog"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === ref.current) onClose(); // backdrop click
      }}
      aria-labelledby="wallpaper-title"
    >
      <div className="dialog-header">
        <h2 id="wallpaper-title">Wallpaper</h2>
        <button type="button" className="icon-button small" onClick={onClose} aria-label="Close">
          <CloseIcon size={18} />
        </button>
      </div>

      <div className="wallpaper-grid" role="radiogroup" aria-label="Choose a wallpaper">
        {WALLPAPERS.map((wallpaper) => {
          const selected = wallpaper.id === currentId;
          const loading = wallpaper.id === loadingId;
          return (
            <button
              key={wallpaper.id}
              type="button"
              role="radio"
              aria-checked={selected}
              className={`wallpaper-option ${selected ? "is-selected" : ""} ${loading ? "is-loading" : ""}`}
              onClick={() => onChoose(wallpaper.id)}
              title={wallpaper.name}
            >
              <img src={wallpaper.thumb} alt="" loading="lazy" />
              <span className="wallpaper-name">{wallpaper.name}</span>
              <span className="wallpaper-deity">{wallpaper.deity}</span>
            </button>
          );
        })}
      </div>

      <p className="wallpaper-credit">
        {current.original ? (
          "The original Bhakti Center artwork."
        ) : (
          <>
            <strong>{current.name}</strong>: {current.credit}. Public domain, via{" "}
            <a href={current.source} target="_blank" rel="noopener noreferrer">
              Wikimedia Commons <ExternalIcon size={12} />
            </a>
          </>
        )}
      </p>
    </dialog>
  );
}
