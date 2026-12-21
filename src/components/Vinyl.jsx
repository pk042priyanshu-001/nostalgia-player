import { useState } from "react";
import { thumbnailUrl } from "../lib/videoMeta";

/** A record that spins while playing, with the song's artwork as its label. */
export function Vinyl({ videoId, isPlaying }) {
  const src = thumbnailUrl(videoId);
  // Remember which image failed so a new track gets a fresh attempt.
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;

  return (
    <div className="vinyl-wrap">
      {showImage && <img className="vinyl-glow" src={src} alt="" aria-hidden="true" />}
      <div className={`vinyl ${isPlaying ? "is-spinning" : ""}`}>
        <div className="vinyl-grooves" />
        <div className="vinyl-label">
          {showImage ? (
            <img key={src} src={src} alt="" onError={() => setFailedSrc(src)} />
          ) : (
            <span className="vinyl-label-fallback">ॐ</span>
          )}
        </div>
        <div className="vinyl-hole" />
      </div>
    </div>
  );
}
