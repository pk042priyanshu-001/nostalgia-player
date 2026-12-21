/**
 * Tiny localStorage wrapper. Never throws: private browsing, a full quota or
 * disabled storage simply means preferences aren't remembered.
 */
const PREFIX = "bhakti-player:";

export const storage = {
  get(key, fallback) {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },

  set(key, value) {
    try {
      window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      // Ignore: storage is a nice-to-have.
    }
  },
};
