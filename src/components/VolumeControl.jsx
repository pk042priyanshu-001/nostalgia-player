import { VolumeIcon } from "./Icons";

export function VolumeControl({ volume, muted, onChange, onToggleMute }) {
  const effective = muted ? 0 : volume;

  return (
    <div className="volume">
      <button
        type="button"
        className="icon-button small"
        onClick={onToggleMute}
        aria-label={muted ? "Unmute" : "Mute"}
        title={muted ? "Unmute (M)" : "Mute (M)"}
      >
        <VolumeIcon muted={muted || volume === 0} level={volume / 100} size={18} />
      </button>
      <input
        className="volume-range"
        type="range"
        min={0}
        max={100}
        step={1}
        value={effective}
        aria-label="Volume"
        aria-valuetext={`${effective}%`}
        style={{ "--progress": `${effective}%` }}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
