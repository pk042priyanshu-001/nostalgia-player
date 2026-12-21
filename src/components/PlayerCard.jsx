import { Equalizer } from "./Equalizer";
import { NextIcon, PauseIcon, PlayIcon, PrevIcon, RepeatIcon, ShuffleIcon } from "./Icons";
import { ProgressBar } from "./ProgressBar";
import { Vinyl } from "./Vinyl";
import { VolumeControl } from "./VolumeControl";

const REPEAT_LABELS = {
  off: "Repeat is off",
  all: "Repeating playlist",
  one: "Repeating this song",
};

export function PlayerCard({ controller, state }) {
  const { status, track, isPlaying, isBuffering, shuffle, repeat, volume, muted, order, pos } = state;
  const ready = status === "ready";
  const loading = status === "loading";

  return (
    <section className="player" aria-label="Music player">
      <Vinyl videoId={track.id} isPlaying={isPlaying} />

      <div className="song-info" aria-live="polite">
        {loading ? (
          <div className="song-title shimmer">Tuning in…</div>
        ) : (
          <>
            <div className="song-title" title={track.title}>
              {track.title || "Untitled"}
            </div>
            <div className="song-meta">
              <Equalizer active={isPlaying} />
              {track.author && <span className="song-artist">{track.author}</span>}
              {ready && order.length > 0 && (
                <span className="song-position">
                  {pos + 1} / {order.length}
                </span>
              )}
            </div>
          </>
        )}
      </div>

      <ProgressBar controller={controller} trackId={track.id} isPlaying={isPlaying} disabled={!ready} />

      <div className="controls">
        <button
          type="button"
          className={`icon-button toggle ${shuffle ? "is-on" : ""}`}
          onClick={() => controller.toggleShuffle()}
          disabled={!ready}
          aria-pressed={shuffle}
          aria-label="Shuffle"
          title="Shuffle (S)"
        >
          <ShuffleIcon size={18} />
        </button>

        <button
          type="button"
          className="icon-button"
          onClick={() => controller.previous()}
          disabled={!ready}
          aria-label="Previous song"
          title="Previous (P)"
        >
          <PrevIcon size={22} />
        </button>

        <button
          type="button"
          className={`play-button ${isBuffering ? "is-buffering" : ""}`}
          onClick={() => controller.togglePlay()}
          disabled={!ready}
          aria-label={isPlaying ? "Pause" : "Play"}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
        >
          {isPlaying ? <PauseIcon size={22} /> : <PlayIcon size={22} />}
        </button>

        <button
          type="button"
          className="icon-button"
          onClick={() => controller.next()}
          disabled={!ready}
          aria-label="Next song"
          title="Next (N)"
        >
          <NextIcon size={22} />
        </button>

        <button
          type="button"
          className={`icon-button toggle ${repeat !== "off" ? "is-on" : ""}`}
          onClick={() => controller.cycleRepeat()}
          disabled={!ready}
          aria-label={REPEAT_LABELS[repeat]}
          title={`${REPEAT_LABELS[repeat]} (R)`}
        >
          <RepeatIcon one={repeat === "one"} size={18} />
        </button>
      </div>

      <VolumeControl
        volume={volume}
        muted={muted}
        onChange={(value) => controller.setVolume(value)}
        onToggleMute={() => controller.toggleMute()}
      />
    </section>
  );
}
