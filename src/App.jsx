import { useCallback, useEffect, useRef, useState } from "react";
import "./App.css";
import { APP_NAME, PLAYLIST_ID, PLAYLIST_URL } from "./config";
import { usePlayer } from "./hooks/usePlayer";
import { useToasts } from "./hooks/useToasts";
import { useFullscreen } from "./hooks/useFullscreen";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { useWallpaper } from "./hooks/useWallpaper";
import { shareMessage, whatsAppUrl } from "./lib/share";
import { Backdrop } from "./components/Backdrop";
import { TopBar } from "./components/TopBar";
import { PlayerCard } from "./components/PlayerCard";
import { QueuePanel } from "./components/QueuePanel";
import { ShortcutsDialog } from "./components/ShortcutsDialog";
import { WallpaperPicker } from "./components/WallpaperPicker";
import { Toasts } from "./components/Toasts";

export default function App() {
  const hostRef = useRef(null);
  const [controller, state] = usePlayer(PLAYLIST_ID, hostRef);
  const [toasts, showToast] = useToasts();
  const [queueOpen, setQueueOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const [wallpapersOpen, setWallpapersOpen] = useState(false);
  const { wallpaper, chooseWallpaper, loadingId } = useWallpaper();
  const fullscreen = useFullscreen();
  const ready = state.status === "ready";

  useEffect(() => controller.onNotice(showToast), [controller, showToast]);

  // Show what's playing in the browser tab.
  useEffect(() => {
    const { title } = state.track;
    document.title = title
      ? `${state.isPlaying ? "▶ " : ""}${title} · ${APP_NAME}`
      : `${APP_NAME} · Devotional Player`;
  }, [state.track, state.isPlaying]);

  // If loading failed because the connection dropped, retry once it's back.
  useEffect(() => {
    if (state.status !== "error") return;
    const onOnline = () => controller.retry();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [state.status, controller]);

  // Open WhatsApp with a ready-written message about the current song.
  const share = useCallback(async () => {
    const { title, author } = controller.getSnapshot().track;
    const url = controller.shareUrl();

    const tab = window.open(whatsAppUrl(shareMessage({ title, author, url })), "_blank");
    if (tab) {
      tab.opener = null; // the new page doesn't need access to this one
      return;
    }

    // The browser blocked the new tab, so offer the link instead.
    try {
      await navigator.clipboard.writeText(url);
      showToast("Couldn't open WhatsApp, so the song link was copied instead");
    } catch {
      window.prompt("Copy this link:", url);
    }
  }, [controller, showToast]);

  useKeyboardShortcuts({
    " ": () => controller.togglePlay(),
    k: () => controller.togglePlay(),
    n: () => controller.next(),
    p: () => controller.previous(),
    "shift+ArrowRight": () => controller.next(),
    "shift+ArrowLeft": () => controller.previous(),
    ArrowRight: () => controller.seekBy(10),
    ArrowLeft: () => controller.seekBy(-10),
    l: () => controller.seekBy(10),
    j: () => controller.seekBy(-10),
    ArrowUp: () => controller.changeVolumeBy(5),
    ArrowDown: () => controller.changeVolumeBy(-5),
    m: () => controller.toggleMute(),
    s: () => ready && controller.toggleShuffle(),
    r: () => ready && controller.cycleRepeat(),
    q: () => ready && setQueueOpen((open) => !open),
    t: () => setSleepMenuOpen((open) => !open),
    w: () => setWallpapersOpen((open) => !open),
    f: () => fullscreen.toggle(),
    "?": () => setShortcutsOpen((open) => !open),
    Escape: () => {
      setQueueOpen(false);
      setSleepMenuOpen(false);
    },
  });

  return (
    <main className="experience">
      <Backdrop isPlaying={state.isPlaying} wallpaper={wallpaper} />

      {/* The real YouTube player lives here, invisible. We only use its audio. */}
      <div ref={hostRef} className="youtube-host" aria-hidden="true" />

      <h1 className="visually-hidden">{APP_NAME}: devotional music player</h1>

      <TopBar
        ready={ready}
        sleep={state.sleep}
        sleepMenuOpen={sleepMenuOpen}
        onSleepMenuOpenChange={setSleepMenuOpen}
        onSleepSelect={(option) => controller.setSleepTimer(option)}
        onOpenQueue={() => setQueueOpen(true)}
        onShare={share}
        onShowShortcuts={() => setShortcutsOpen(true)}
        onOpenWallpapers={() => setWallpapersOpen(true)}
        fullscreen={fullscreen}
      />

      {state.status === "error" ? (
        <div className="notice-card player-error" role="alert">
          <h2>The music paused for a moment</h2>
          <p>{state.error}</p>
          <div className="notice-actions">
            <button type="button" className="primary-button" onClick={() => controller.retry()}>
              Try again
            </button>
            <a className="secondary-button" href={PLAYLIST_URL} target="_blank" rel="noopener noreferrer">
              Open on YouTube Music
            </a>
          </div>
        </div>
      ) : (
        <PlayerCard controller={controller} state={state} />
      )}

      <QueuePanel
        open={queueOpen}
        onClose={() => setQueueOpen(false)}
        state={state}
        onPlay={(id) => controller.playId(id)}
      />

      <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <WallpaperPicker
        open={wallpapersOpen}
        onClose={() => setWallpapersOpen(false)}
        currentId={wallpaper.id}
        loadingId={loadingId}
        onChoose={chooseWallpaper}
      />
      <Toasts toasts={toasts} />
    </main>
  );
}
