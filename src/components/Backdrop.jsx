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

function Stars() {
  const [stars] = useState(() => makeStars(46));
  return (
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
  );
}

/**
 * One wallpaper. The original artwork fills the screen; paintings are shown
 * whole, like framed art, over a blurred, darkened copy of themselves.
 */
function WallpaperLayer({ wallpaper, entering, onEntered }) {
  return (
    <div
      className={`wallpaper ${entering ? "is-entering" : ""}`}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onEntered?.();
      }}
    >
      {wallpaper.src ? (
        <>
          <div className="wallpaper-fill" style={{ backgroundImage: `url("${wallpaper.src}")` }} />
          <div className="wallpaper-frame">
            <img className="wallpaper-art" src={wallpaper.src} alt="" decoding="async" />
          </div>
        </>
      ) : (
        <div className="backdrop-image" />
      )}
    </div>
  );
}

/** The wallpaper (crossfading when it changes), a slow "breathing" zoom while music plays, and stars. */
export function Backdrop({ isPlaying, wallpaper }) {
  // Keep the outgoing wallpaper on screen until the new one has faded in.
  // (Adjusting state while rendering is React's recommended pattern for this.)
  const [layers, setLayers] = useState({ current: wallpaper, previous: null });
  if (layers.current.id !== wallpaper.id) {
    setLayers({ current: wallpaper, previous: layers.current });
  }

  return (
    <div className={`backdrop ${isPlaying ? "is-playing" : ""}`} aria-hidden="true">
      {layers.previous && <WallpaperLayer key={layers.previous.id} wallpaper={layers.previous} />}
      <WallpaperLayer
        key={layers.current.id}
        wallpaper={layers.current}
        entering={Boolean(layers.previous)}
        onEntered={() => setLayers((state) => ({ ...state, previous: null }))}
      />
      {layers.current.original && <Stars />}
      <div className="backdrop-vignette" />
    </div>
  );
}
