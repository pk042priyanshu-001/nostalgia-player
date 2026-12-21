import { useCallback, useSyncExternalStore } from "react";

const subscribe = (callback) => {
  document.addEventListener("fullscreenchange", callback);
  return () => document.removeEventListener("fullscreenchange", callback);
};
const getSnapshot = () => Boolean(document.fullscreenElement);

/** Returns `{ supported, isFullscreen, toggle }`. iPhones don't support it. */
export function useFullscreen() {
  const isFullscreen = useSyncExternalStore(subscribe, getSnapshot);
  const supported = typeof document !== "undefined" && document.fullscreenEnabled === true;

  const toggle = useCallback(() => {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }, []);

  return { supported, isFullscreen, toggle };
}
