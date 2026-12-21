/**
 * Loads the YouTube IFrame Player API exactly once, no matter how many times
 * it's requested (React StrictMode mounts effects twice in development).
 */
const API_SRC = "https://www.youtube.com/iframe_api";

let apiPromise = null;

export function loadYouTubeApi({ timeoutMs = 15_000 } = {}) {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const fail = (message) => {
      clearTimeout(timer);
      apiPromise = null; // allow a later retry
      document.querySelector(`script[src="${API_SRC}"]`)?.remove();
      reject(new Error(message));
    };

    const timer = setTimeout(() => fail("Timed out loading YouTube"), timeoutMs);

    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      previousCallback?.();
      resolve(window.YT);
    };

    const script = document.createElement("script");
    script.src = API_SRC;
    script.async = true;
    script.onerror = () => fail("Couldn't load YouTube");
    document.head.appendChild(script);
  });

  return apiPromise;
}

/** YouTube's player states, so the code reads as words instead of numbers. */
export const PlayerState = Object.freeze({
  UNSTARTED: -1,
  ENDED: 0,
  PLAYING: 1,
  PAUSED: 2,
  BUFFERING: 3,
  CUED: 5,
});
