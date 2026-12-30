import { useCallback, useRef, useState } from "react";
import { DEFAULT_WALLPAPER_ID, findWallpaper } from "../wallpapers";
import { storage } from "../lib/storage";

/**
 * The chosen wallpaper, remembered between visits.
 *
 * A new wallpaper is downloaded and decoded *before* it's shown, so the
 * crossfade never reveals a half-loaded image. `loadingId` lets the picker
 * show a spinner meanwhile.
 */
export function useWallpaper() {
  const [wallpaper, setWallpaper] = useState(() =>
    findWallpaper(storage.get("wallpaper", DEFAULT_WALLPAPER_ID)),
  );
  const [loadingId, setLoadingId] = useState(null);
  const latestRequest = useRef(null);

  const chooseWallpaper = useCallback((id) => {
    const next = findWallpaper(id);
    latestRequest.current = next.id;
    storage.set("wallpaper", next.id);

    if (!next.src) {
      setLoadingId(null);
      setWallpaper(next);
      return;
    }

    setLoadingId(next.id);
    const image = new Image();
    image.src = next.src;
    image
      .decode()
      .catch(() => {}) // show it anyway; the browser will retry the load
      .then(() => {
        // Ignore stale loads if the user has already picked something else.
        if (latestRequest.current !== next.id) return;
        setLoadingId(null);
        setWallpaper(next);
      });
  }, []);

  return { wallpaper, chooseWallpaper, loadingId };
}
