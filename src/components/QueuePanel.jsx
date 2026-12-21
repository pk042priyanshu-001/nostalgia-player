import { useEffect, useRef, useState } from "react";
import { useVideoMetas } from "../hooks/useVideoMetas";
import { matchesQuery } from "../lib/queue";
import { thumbnailUrl } from "../lib/videoMeta";
import { Equalizer } from "./Equalizer";
import { CloseIcon, SearchIcon } from "./Icons";

export function QueuePanel({ open, onClose, state, onPlay }) {
  const { ids, order, track, isPlaying, unavailable, shuffle } = state;
  const [query, setQuery] = useState("");
  const panelRef = useRef(null);
  const searchRef = useRef(null);
  const getMeta = useVideoMetas(ids, open);

  // Focus the search box on open; return focus to the page on close.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    searchRef.current?.focus({ preventScroll: true });
    return () => previouslyFocused?.focus?.({ preventScroll: true });
  }, [open]);

  // Scroll the current song into view when opening.
  useEffect(() => {
    if (!open) return;
    panelRef.current
      ?.querySelector(".queue-item.is-current")
      ?.scrollIntoView({ block: "center" });
  }, [open]);

  // Cheap enough to rebuild each render; titles arrive via useVideoMetas re-renders.
  const items = order.map((id, index) => {
    const meta = getMeta(id);
    return {
      id,
      index,
      title: meta?.title || "",
      author: meta?.author || "",
      unavailable: unavailable.includes(id) || meta?.unavailable === true,
    };
  });

  const visible = items.filter((item) => matchesQuery(`${item.title} ${item.author}`, query));

  return (
    <>
      <div className={`scrim ${open ? "is-open" : ""}`} onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={`queue ${open ? "is-open" : ""}`}
        aria-label="Queue"
        aria-hidden={!open}
        inert={!open}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            onClose();
          }
        }}
      >
        <div className="queue-header">
          <div>
            <h2>{shuffle ? "Up next · shuffled" : "Up next"}</h2>
            <p>{order.length} songs</p>
          </div>
          <button type="button" className="icon-button small" onClick={onClose} aria-label="Close queue">
            <CloseIcon size={18} />
          </button>
        </div>

        <label className="queue-search">
          <SearchIcon size={16} />
          <input
            ref={searchRef}
            type="search"
            placeholder="Search songs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search songs"
          />
        </label>

        <ol className="queue-list">
          {visible.map((item) => {
            const isCurrent = item.id === track.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  className={`queue-item ${isCurrent ? "is-current" : ""} ${item.unavailable ? "is-unavailable" : ""}`}
                  onClick={() => onPlay(item.id)}
                  disabled={item.unavailable}
                  aria-current={isCurrent ? "true" : undefined}
                >
                  <span className="queue-index">
                    {isCurrent ? <Equalizer active={isPlaying} /> : item.index + 1}
                  </span>
                  <img className="queue-thumb" src={thumbnailUrl(item.id, "mqdefault")} alt="" loading="lazy" />
                  <span className="queue-text">
                    <span className="queue-title">
                      {item.title || (item.unavailable ? "Unavailable" : <span className="shimmer">Loading…</span>)}
                    </span>
                    <span className="queue-author">
                      {item.unavailable ? "Can't be played here" : item.author}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && <li className="queue-empty">No songs match “{query}”.</li>}
        </ol>
      </aside>
    </>
  );
}
