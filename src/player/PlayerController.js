/**
 * PlayerController owns the hidden YouTube player and all playback logic.
 *
 * It lives outside React on purpose: YouTube calls us back from its own event
 * handlers, and keeping state in a plain object means those handlers never see
 * stale React state. React reads it through `useSyncExternalStore`
 * (see usePlayer.js) and re-renders whenever `setState` is called.
 *
 * Playback model: we read the playlist's video ids once, then play videos one
 * at a time with `loadVideoById`. That gives us full control over shuffle,
 * repeat, skipping unplayable songs and the "stop after this song" timer.
 */
import { loadYouTubeApi, PlayerState } from "../lib/youtubeApi";
import { storage } from "../lib/storage";
import { buildOrder, nextRepeatMode, stepPosition } from "../lib/queue";
import { clamp } from "../lib/format";
import { cleanAuthor, fetchVideoMeta, getCachedMeta, isKnownUnavailable, rememberMeta } from "../lib/videoMeta";
import { SLEEP_FADE_MS } from "../config";

const READY_TIMEOUT_MS = 20_000;
const PLAYLIST_TIMEOUT_MS = 12_000;
const SAVE_POSITION_EVERY_MS = 5_000;
const RESTART_THRESHOLD_S = 3;

function initialState() {
  const prefs = storage.get("prefs", {});
  return {
    status: "loading", // "loading" | "ready" | "error"
    error: null,
    ids: [],
    order: [],
    pos: 0,
    track: { id: null, title: "", author: "" },
    isPlaying: false,
    isBuffering: false,
    volume: Number.isFinite(prefs.volume) ? clamp(prefs.volume, 0, 100) : 80,
    muted: prefs.muted === true,
    shuffle: prefs.shuffle === true,
    repeat: ["off", "all", "one"].includes(prefs.repeat) ? prefs.repeat : "all",
    unavailable: [],
    sleep: null, // { kind: "time", endsAt, minutes, fading } | { kind: "track" }
  };
}

export class PlayerController {
  constructor({ playlistId }) {
    this.playlistId = playlistId;
    this.state = initialState();
    this.listeners = new Set();
    this.noticeListeners = new Set();
    this.generation = 0;
    this.yt = null;
    this.container = null;
    this.resumeAt = 0;
    this.wantsToPlay = false;
    this.consecutiveErrors = 0;
    this.timers = { save: null, sleep: null, fade: null };
  }

  /* ------------------------------------------------------------------ */
  /* Store plumbing (used by useSyncExternalStore)                       */
  /* ------------------------------------------------------------------ */

  subscribe = (listener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = () => this.state;

  onNotice = (listener) => {
    this.noticeListeners.add(listener);
    return () => this.noticeListeners.delete(listener);
  };

  setState(patch) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }

  notify(message) {
    this.noticeListeners.forEach((listener) => listener(message));
  }

  savePrefs() {
    const { volume, muted, shuffle, repeat } = this.state;
    storage.set("prefs", { volume, muted, shuffle, repeat });
  }

  /* ------------------------------------------------------------------ */
  /* Lifecycle                                                           */
  /* ------------------------------------------------------------------ */

  async mount(container) {
    const generation = ++this.generation;
    const isCurrent = () => generation === this.generation;
    this.container = container;
    this.setState({ status: "loading", error: null });

    try {
      const YT = await loadYouTubeApi();
      if (!isCurrent()) return;

      await this.createPlayer(YT, container);
      if (!isCurrent()) return;

      const ids = await this.waitForPlaylist(isCurrent);
      if (!isCurrent()) return;
      if (!ids.length) {
        throw new Error("This playlist couldn't be loaded. It may be private, empty or removed.");
      }

      this.startSession(ids);
      this.timers.save = setInterval(() => this.savePosition(), SAVE_POSITION_EVERY_MS);
    } catch (error) {
      if (!isCurrent()) return;
      console.error("[player]", error);
      this.teardownPlayer();
      this.setState({
        status: "error",
        error: error?.message || "Something went wrong while loading the music.",
      });
    }
  }

  destroy() {
    this.savePosition();
    this.generation++;
    this.clearSleepTimers();
    clearInterval(this.timers.save);
    this.teardownPlayer();
    this.setState({ isPlaying: false, isBuffering: false });
  }

  retry() {
    if (!this.container) return;
    this.destroy();
    this.mount(this.container);
  }

  teardownPlayer() {
    try {
      this.yt?.destroy();
    } catch {
      // The iframe may already be gone.
    }
    this.yt = null;
    if (this.container) this.container.replaceChildren();
  }

  createPlayer(YT, container) {
    // YouTube replaces the element we hand it with an iframe, so give it a
    // throwaway child rather than a node React manages.
    const host = document.createElement("div");
    container.replaceChildren(host);

    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error("YouTube took too long to respond. Please try again.")),
        READY_TIMEOUT_MS,
      );

      this.yt = new YT.Player(host, {
        width: 200,
        height: 200,
        playerVars: {
          listType: "playlist",
          list: this.playlistId,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            clearTimeout(timer);
            resolve();
          },
          onStateChange: (event) => this.handleStateChange(event.data),
          onError: (event) => this.handleError(event.data),
        },
      });
    });
  }

  /** The playlist's ids arrive shortly after `onReady`, so poll briefly. */
  async waitForPlaylist(isCurrent) {
    const deadline = Date.now() + PLAYLIST_TIMEOUT_MS;
    while (Date.now() < deadline && isCurrent()) {
      const ids = this.yt?.getPlaylist?.();
      if (Array.isArray(ids) && ids.length) return [...new Set(ids)];
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return [];
  }

  startSession(ids) {
    const params = new URLSearchParams(window.location.search);
    const linkedId = params.get("v");
    const saved = storage.get("lastTrack", null);

    let startId = ids[0];
    let startAt = 0;
    if (linkedId && ids.includes(linkedId)) {
      startId = linkedId;
      startAt = Number(params.get("t")) || 0;
    } else if (saved?.id && ids.includes(saved.id)) {
      startId = saved.id;
      startAt = saved.time > 5 ? saved.time : 0;
    }

    // Shared links are consumed once; afterwards the saved position wins.
    if (linkedId) {
      params.delete("v");
      params.delete("t");
      const query = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : "") + window.location.hash);
    }

    const order = buildOrder(ids, startId, this.state.shuffle);
    this.applyVolume();
    this.resumeAt = startAt;
    // A fresh start (including "Try again") gives every song another chance.
    this.consecutiveErrors = 0;
    this.wantsToPlay = false;

    this.setState({
      status: "ready",
      error: null,
      unavailable: [],
      ids,
      order,
      pos: order.indexOf(startId),
      track: this.trackInfo(startId),
    });

    this.yt.cueVideoById({ videoId: startId, startSeconds: Math.floor(startAt) });
    this.loadTrackMeta(startId);
  }

  /* ------------------------------------------------------------------ */
  /* YouTube events                                                      */
  /* ------------------------------------------------------------------ */

  handleStateChange(ytState) {
    if (this.state.status !== "ready") return;

    switch (ytState) {
      case PlayerState.PLAYING:
        this.consecutiveErrors = 0;
        this.resumeAt = 0;
        this.setState({ isPlaying: true, isBuffering: false });
        this.syncTrackMeta();
        break;
      case PlayerState.PAUSED:
        this.setState({ isPlaying: false, isBuffering: false });
        this.savePosition();
        break;
      case PlayerState.BUFFERING:
        this.setState({ isBuffering: true });
        break;
      case PlayerState.CUED:
        this.setState({ isBuffering: this.wantsToPlay });
        this.syncTrackMeta();
        // YouTube drops playVideo() calls made while a song is still being
        // cued, so honour an early press of "play" now that it's ready.
        if (this.wantsToPlay) this.yt?.playVideo();
        break;
      case PlayerState.ENDED:
        this.handleEnded();
        break;
      default:
        break;
    }
  }

  handleEnded() {
    const { repeat, order, pos, sleep } = this.state;

    if (sleep?.kind === "track") {
      this.wantsToPlay = false;
      this.setState({ isPlaying: false, sleep: null });
      this.notify("Sleep timer finished. Goodnight 🌙");
      return;
    }

    if (repeat === "one") {
      this.yt.seekTo(0, true);
      this.yt.playVideo();
      return;
    }

    const nextPos = stepPosition(order, pos, 1, {
      wrap: repeat === "all",
      isSkippable: this.isSkippable,
    });

    if (nextPos === -1) {
      this.wantsToPlay = false;
      this.setState({ isPlaying: false, isBuffering: false });
      this.notify("End of playlist");
      return;
    }
    this.loadPosition(nextPos, { autoplay: true });
  }

  handleError(code) {
    if (this.state.status !== "ready") return; // mount() reports load failures
    const { track, unavailable, order } = this.state;
    console.warn(`[player] YouTube error ${code} for video ${track.id}`);

    const nowUnavailable = track.id && !unavailable.includes(track.id)
      ? [...unavailable, track.id]
      : unavailable;
    this.consecutiveErrors++;
    this.setState({ unavailable: nowUnavailable, isBuffering: false, isPlaying: false });

    const playable = order.filter((id) => !this.isSkippable(id));
    if (playable.length === 0 || this.consecutiveErrors > order.length) {
      this.setState({
        status: "error",
        // When *every* song fails, it's almost never the songs: YouTube is
        // usually blocking this network (VPNs often trigger its bot check).
        error:
          "YouTube wouldn't play any songs on this connection. If you're using a VPN, turn it off and try again.",
      });
      return;
    }

    this.notify(`Skipped “${track.title || "a song"}” — it can't be played here`);
    const nextPos = stepPosition(order, this.state.pos, 1, { isSkippable: this.isSkippable });
    if (nextPos !== -1) this.loadPosition(nextPos, { autoplay: this.wantsToPlay });
  }

  isSkippable = (id) => this.state.unavailable.includes(id) || isKnownUnavailable(id);

  /* ------------------------------------------------------------------ */
  /* Track metadata                                                      */
  /* ------------------------------------------------------------------ */

  trackInfo(id) {
    const cached = getCachedMeta(id);
    return { id, title: cached?.title || "", author: cached?.author || "" };
  }

  /** Prefer what the player knows; it's instant and always accurate. */
  syncTrackMeta() {
    const data = this.yt?.getVideoData?.();
    const { id, title, author } = this.state.track;
    if (!data || data.video_id !== id || !data.title) return;
    // A cued (not yet played) video often reports no author; keep what we have.
    const next = { title: data.title, author: cleanAuthor(data.author) || author };
    rememberMeta(id, next);
    if (next.title !== title || next.author !== author) {
      this.setState({ track: { id, ...next } });
    }
  }

  loadTrackMeta(id) {
    fetchVideoMeta(id).then((meta) => {
      if (!meta?.title || this.state.track.id !== id || this.state.track.title) return;
      this.setState({ track: { id, title: meta.title, author: meta.author } });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Transport controls                                                  */
  /* ------------------------------------------------------------------ */

  get isReady() {
    return this.state.status === "ready" && !!this.yt;
  }

  loadPosition(pos, { autoplay }) {
    const id = this.state.order[pos];
    if (!id || !this.yt) return;
    this.resumeAt = 0;
    this.setState({ pos, track: this.trackInfo(id), isBuffering: autoplay });
    if (autoplay) {
      this.wantsToPlay = true;
      this.yt.loadVideoById(id);
    } else {
      this.yt.cueVideoById(id);
    }
    this.loadTrackMeta(id);
  }

  play() {
    if (!this.isReady) return;
    this.wantsToPlay = true;
    const ytState = this.yt.getPlayerState?.();
    // At the end of the playlist with repeat off, "play" starts over.
    if (ytState === PlayerState.ENDED && this.state.repeat === "off") {
      const first = stepPosition(this.state.order, -1, 1, { isSkippable: this.isSkippable });
      if (first !== -1) this.loadPosition(first, { autoplay: true });
      return;
    }
    this.yt.playVideo();
  }

  pause() {
    if (!this.isReady) return;
    this.wantsToPlay = false;
    this.yt.pauseVideo();
  }

  togglePlay() {
    if (this.state.isPlaying) this.pause();
    else this.play();
  }

  next() {
    if (!this.isReady) return;
    const nextPos = stepPosition(this.state.order, this.state.pos, 1, { isSkippable: this.isSkippable });
    if (nextPos !== -1) this.loadPosition(nextPos, { autoplay: true });
  }

  previous() {
    if (!this.isReady) return;
    if (this.getCurrentTime() > RESTART_THRESHOLD_S) {
      this.seek(0);
      return;
    }
    const prevPos = stepPosition(this.state.order, this.state.pos, -1, { isSkippable: this.isSkippable });
    if (prevPos !== -1) this.loadPosition(prevPos, { autoplay: true });
  }

  playId(id) {
    if (!this.isReady) return;
    const pos = this.state.order.indexOf(id);
    if (pos === -1) return;
    if (pos === this.state.pos) {
      this.play();
      return;
    }
    this.loadPosition(pos, { autoplay: true });
  }

  getCurrentTime() {
    if (this.resumeAt && !this.state.isPlaying) return this.resumeAt;
    return this.yt?.getCurrentTime?.() || 0;
  }

  getDuration() {
    return this.yt?.getDuration?.() || 0;
  }

  /** Fraction (0–1) of the video that has been downloaded. */
  getBufferedFraction() {
    return this.yt?.getVideoLoadedFraction?.() || 0;
  }

  seek(seconds, { final = true } = {}) {
    if (!this.isReady) return;
    const duration = this.getDuration();
    const target = clamp(seconds, 0, duration || seconds);
    this.resumeAt = 0;
    this.yt.seekTo(target, final);
  }

  seekBy(delta) {
    this.seek(this.getCurrentTime() + delta);
  }

  /* ------------------------------------------------------------------ */
  /* Volume                                                              */
  /* ------------------------------------------------------------------ */

  applyVolume() {
    if (!this.yt) return;
    this.yt.setVolume(this.state.volume);
    if (this.state.muted) this.yt.mute();
    else this.yt.unMute();
  }

  setVolume(volume) {
    const next = Math.round(clamp(volume, 0, 100));
    this.setState({ volume: next, muted: next === 0 ? this.state.muted : false });
    if (!this.state.sleep?.fading) this.applyVolume();
    this.savePrefs();
  }

  changeVolumeBy(delta) {
    this.setVolume((this.state.muted ? 0 : this.state.volume) + delta);
  }

  toggleMute() {
    const muted = !this.state.muted;
    // Unmuting at volume 0 would still be silent, so bring it back up.
    const volume = !muted && this.state.volume === 0 ? 50 : this.state.volume;
    this.setState({ muted, volume });
    this.applyVolume();
    this.savePrefs();
  }

  /* ------------------------------------------------------------------ */
  /* Shuffle & repeat                                                    */
  /* ------------------------------------------------------------------ */

  toggleShuffle() {
    const shuffle = !this.state.shuffle;
    const currentId = this.state.track.id;
    const order = buildOrder(this.state.ids, currentId, shuffle);
    this.setState({ shuffle, order, pos: Math.max(0, order.indexOf(currentId)) });
    this.savePrefs();
    this.notify(shuffle ? "Shuffle on" : "Shuffle off");
  }

  cycleRepeat() {
    const repeat = nextRepeatMode(this.state.repeat);
    this.setState({ repeat });
    this.savePrefs();
    this.notify({ off: "Repeat off", all: "Repeating playlist", one: "Repeating this song" }[repeat]);
  }

  /* ------------------------------------------------------------------ */
  /* Sleep timer                                                         */
  /* ------------------------------------------------------------------ */

  /** `option` is a number of minutes, "track" (end of song) or null (off). */
  setSleepTimer(option) {
    this.clearSleepTimers();

    if (option == null) {
      this.setState({ sleep: null });
      this.notify("Sleep timer off");
      return;
    }

    if (option === "track") {
      this.setState({ sleep: { kind: "track" } });
      this.notify("Music will stop after this song");
      return;
    }

    const durationMs = option * 60_000;
    this.setState({ sleep: { kind: "time", minutes: option, endsAt: Date.now() + durationMs, fading: false } });
    this.timers.sleep = setTimeout(() => this.fadeOutAndStop(), Math.max(0, durationMs - SLEEP_FADE_MS));
    this.notify(`Sleep timer set for ${option} minutes`);
  }

  fadeOutAndStop() {
    const steps = 40;
    let step = 0;
    this.setState({ sleep: { ...this.state.sleep, fading: true } });

    this.timers.fade = setInterval(() => {
      step++;
      const level = this.state.volume * (1 - step / steps);
      this.yt?.setVolume(Math.max(0, Math.round(level)));

      if (step >= steps) {
        clearInterval(this.timers.fade);
        this.pause();
        this.setState({ sleep: null });
        this.applyVolume(); // restore the user's volume for next time
        this.notify("Sleep timer finished. Goodnight 🌙");
      }
    }, SLEEP_FADE_MS / steps);
  }

  clearSleepTimers() {
    clearTimeout(this.timers.sleep);
    clearInterval(this.timers.fade);
    if (this.state.sleep?.fading) this.applyVolume();
  }

  /* ------------------------------------------------------------------ */
  /* Persistence                                                         */
  /* ------------------------------------------------------------------ */

  savePosition() {
    const id = this.state.track.id;
    if (!id || this.state.status !== "ready") return;
    storage.set("lastTrack", { id, time: Math.floor(this.getCurrentTime()) });
  }

  /** Link to the current song at the current moment. */
  shareUrl({ withTime = false } = {}) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    if (this.state.track.id) url.searchParams.set("v", this.state.track.id);
    const time = Math.floor(this.getCurrentTime());
    if (withTime && time > 0) url.searchParams.set("t", String(time));
    return url.toString();
  }
}
