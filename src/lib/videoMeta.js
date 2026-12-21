/**
 * Song titles for the queue come from YouTube's public oEmbed endpoint
 * (no API key needed). Results are cached in memory and in localStorage so
 * the queue fills instantly on the next visit.
 */
import { storage } from "./storage";

const CACHE_KEY = "videoMeta";
const MAX_CACHED = 600;

const cache = new Map(Object.entries(storage.get(CACHE_KEY, {}) || {}));
const inflight = new Map();
let persistTimer = null;

function persistSoon() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    const entries = [...cache.entries()].slice(-MAX_CACHED);
    storage.set(CACHE_KEY, Object.fromEntries(entries));
  }, 500);
}

/** Returns `{ title, author, unavailable? }` if known, otherwise undefined. */
export function getCachedMeta(id) {
  return cache.get(id);
}

/** "Artist - Topic" (YouTube's auto-generated channels) → "Artist". */
export function cleanAuthor(author) {
  return (author || "").replace(/\s+-\s+Topic$/i, "").trim();
}

export function rememberMeta(id, meta) {
  if (!id || !meta?.title) return;
  const existing = cache.get(id);
  const author = cleanAuthor(meta.author) || existing?.author || "";
  if (existing?.title === meta.title && existing?.author === author) return;
  cache.set(id, { title: meta.title, author });
  persistSoon();
}

export function fetchVideoMeta(id) {
  if (cache.has(id)) return Promise.resolve(cache.get(id));
  if (inflight.has(id)) return inflight.get(id);

  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
  const request = fetch(
    `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(watchUrl)}`,
  )
    .then(async (response) => {
      if (response.ok) {
        const json = await response.json();
        return { title: json.title, author: cleanAuthor(json.author_name) };
      }
      // 401/403: embedding disabled. 404: removed or private.
      if ([401, 403, 404].includes(response.status)) return { title: "", author: "", unavailable: true };
      return null; // transient error: don't cache
    })
    .catch(() => null)
    .then((meta) => {
      inflight.delete(id);
      if (meta) {
        cache.set(id, meta);
        persistSoon();
      }
      return meta;
    });

  inflight.set(id, request);
  return request;
}

export function isKnownUnavailable(id) {
  return cache.get(id)?.unavailable === true;
}

export function thumbnailUrl(id, quality = "hqdefault") {
  return id ? `https://i.ytimg.com/vi/${id}/${quality}.jpg` : "";
}
