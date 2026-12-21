import { useEffect, useReducer } from "react";
import { fetchVideoMeta, getCachedMeta } from "../lib/videoMeta";

const CONCURRENCY = 4;

/**
 * Fetches titles for every id in `ids` (only while `enabled`), a few at a
 * time, and re-renders as they arrive. Returns a lookup function.
 */
export function useVideoMetas(ids, enabled) {
  const [, rerender] = useReducer((n) => n + 1, 0);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let frame = 0;
    const queue = ids.filter((id) => !getCachedMeta(id));

    const scheduleRender = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!cancelled) rerender();
      });
    };

    const worker = async () => {
      while (!cancelled && queue.length) {
        await fetchVideoMeta(queue.shift());
        scheduleRender();
      }
    };

    for (let i = 0; i < CONCURRENCY; i++) worker();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [ids, enabled]);

  return getCachedMeta;
}
