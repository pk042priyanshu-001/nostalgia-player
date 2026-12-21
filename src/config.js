/**
 * App-wide configuration.
 *
 * The playlist can be swapped without touching code by setting
 * VITE_PLAYLIST_ID in a `.env.local` file (see `.env.example`).
 */
export const PLAYLIST_ID =
  import.meta.env.VITE_PLAYLIST_ID || "PLGJ7g16SnT0z34kR5RpcTvnZR7ZqW9Ilb";

export const PLAYLIST_URL = `https://music.youtube.com/playlist?list=${PLAYLIST_ID}`;

export const APP_NAME = "Bhakti Center";

/** Sleep timer presets, in minutes. */
export const SLEEP_PRESETS = [15, 30, 45, 60, 90];

/** How long the sleep timer takes to fade the volume to silence. */
export const SLEEP_FADE_MS = 20_000;
