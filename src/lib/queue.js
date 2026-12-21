/**
 * Pure queue helpers, kept free of React and YouTube so they're easy to test.
 *
 * The playlist is a list of video ids. The "order" is the sequence we actually
 * play: identical to the playlist normally, or shuffled with the current song
 * kept first so turning shuffle on never interrupts what's playing.
 */

/** Fisher–Yates shuffle that returns a new array. */
export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function buildOrder(ids, currentId, shuffle, random = Math.random) {
  if (!shuffle) return [...ids];
  const rest = ids.filter((id) => id !== currentId);
  const head = ids.includes(currentId) ? [currentId] : [];
  return [...head, ...shuffled(rest, random)];
}

/**
 * Finds the next playable position in `order`, moving `direction` (+1 / -1)
 * from `pos` and skipping ids for which `isSkippable(id)` is true.
 *
 * Returns -1 when there's nothing playable in that direction (or at all).
 */
export function stepPosition(order, pos, direction, { wrap = true, isSkippable = () => false } = {}) {
  const length = order.length;
  if (length === 0) return -1;

  let next = pos;
  for (let i = 0; i < length; i++) {
    next += direction;
    if (next >= length || next < 0) {
      if (!wrap) return -1;
      next = (next + length) % length;
    }
    if (!isSkippable(order[next])) return next;
  }
  return -1;
}

/** Repeat modes cycle in this order when the repeat button is pressed. */
export const REPEAT_MODES = ["off", "all", "one"];

export function nextRepeatMode(mode) {
  const index = REPEAT_MODES.indexOf(mode);
  return REPEAT_MODES[(index + 1) % REPEAT_MODES.length];
}

/** Case- and accent-insensitive search over titles/artists. */
export function matchesQuery(text, query) {
  if (!query) return true;
  const normalize = (s) =>
    s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return normalize(text || "").includes(normalize(query.trim()));
}
