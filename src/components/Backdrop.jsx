import { useState } from "react";

/** Small deterministic PRNG so the star field is identical on every render. */
function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(count) {
  const random = mulberry32(108);
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${(random() * 100).toFixed(2)}%`,
    top: `${(random() * 70).toFixed(2)}%`,
    size: `${(1 + random() * 2).toFixed(1)}px`,
    delay: `${(random() * 6).toFixed(2)}s`,
    duration: `${(3 + random() * 5).toFixed(2)}s`,
  }));
}

/** The artwork, a slow "breathing" zoom while music plays, and twinkling stars. */
export function Backdrop({ isPlaying }) {
  const [stars] = useState(() => makeStars(46));

  return (
    <div className={`backdrop ${isPlaying ? "is-playing" : ""}`} aria-hidden="true">
      <div className="backdrop-image" />
      <div className="stars">
        {stars.map((star) => (
          <span
            key={star.id}
            className="star"
            style={{
              left: star.left,
              top: star.top,
              width: star.size,
              height: star.size,
              animationDelay: star.delay,
              animationDuration: star.duration,
            }}
          />
        ))}
      </div>
      <div className="backdrop-vignette" />
    </div>
  );
}
