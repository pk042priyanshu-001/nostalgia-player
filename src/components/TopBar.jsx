import { PLAYLIST_URL } from "../config";
import { CollapseIcon, ExpandIcon, ExternalIcon, ImageIcon, KeyboardIcon, QueueIcon, ShareIcon } from "./Icons";
import { SleepTimerMenu } from "./SleepTimerMenu";

export function TopBar({
  ready,
  sleep,
  sleepMenuOpen,
  onSleepMenuOpenChange,
  onSleepSelect,
  onOpenQueue,
  onShare,
  onShowShortcuts,
  onOpenWallpapers,
  fullscreen,
}) {
  return (
    <header className="top-bar">
      <button type="button" className="chip" onClick={onOpenWallpapers} aria-label="Change wallpaper" title="Wallpaper (W)">
        <ImageIcon size={17} />
      </button>

      <SleepTimerMenu
        sleep={sleep}
        open={sleepMenuOpen}
        onOpenChange={onSleepMenuOpenChange}
        onSelect={onSleepSelect}
      />

      <button type="button" className="chip" onClick={onShare} disabled={!ready} aria-label="Share this song on WhatsApp" title="Share on WhatsApp">
        <ShareIcon size={17} />
      </button>

      {fullscreen.supported && (
        <button
          type="button"
          className="chip"
          onClick={fullscreen.toggle}
          aria-label={fullscreen.isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          title="Fullscreen (F)"
        >
          {fullscreen.isFullscreen ? <CollapseIcon size={17} /> : <ExpandIcon size={17} />}
        </button>
      )}

      <button
        type="button"
        className="chip hide-on-touch"
        onClick={onShowShortcuts}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <KeyboardIcon size={17} />
      </button>

      <button type="button" className="chip" onClick={onOpenQueue} disabled={!ready} aria-label="Open queue" title="Queue (Q)">
        <QueueIcon size={17} />
        <span className="chip-text">Queue</span>
      </button>

      <a className="chip chip-light" href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer" title="Open playlist on YouTube Music">
        <span className="chip-text">Playlist</span>
        <ExternalIcon size={15} />
      </a>
    </header>
  );
}
