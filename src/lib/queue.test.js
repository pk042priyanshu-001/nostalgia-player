import { describe, expect, it } from "vitest";
import { buildOrder, matchesQuery, nextRepeatMode, shuffled, stepPosition } from "./queue";

/** Deterministic "random" numbers for repeatable shuffles. */
function seeded(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("shuffled", () => {
  it("keeps every item exactly once and doesn't mutate the input", () => {
    const input = ["a", "b", "c", "d", "e"];
    const result = shuffled(input, seeded([0.1, 0.9, 0.5, 0.3]));
    expect(result).toHaveLength(5);
    expect([...result].sort()).toEqual(input);
    expect(input).toEqual(["a", "b", "c", "d", "e"]);
  });
});

describe("buildOrder", () => {
  const ids = ["a", "b", "c", "d"];

  it("returns playlist order when shuffle is off", () => {
    expect(buildOrder(ids, "c", false)).toEqual(ids);
  });

  it("keeps the current song first when shuffling", () => {
    const order = buildOrder(ids, "c", true, seeded([0.7, 0.2, 0.4]));
    expect(order[0]).toBe("c");
    expect([...order].sort()).toEqual(ids);
  });

  it("still shuffles everything if the current song isn't in the list", () => {
    const order = buildOrder(ids, "zzz", true, seeded([0.5]));
    expect([...order].sort()).toEqual(ids);
  });
});

describe("stepPosition", () => {
  const order = ["a", "b", "c", "d"];

  it("moves forward and backward", () => {
    expect(stepPosition(order, 1, 1)).toBe(2);
    expect(stepPosition(order, 1, -1)).toBe(0);
  });

  it("wraps around by default", () => {
    expect(stepPosition(order, 3, 1)).toBe(0);
    expect(stepPosition(order, 0, -1)).toBe(3);
  });

  it("returns -1 at the edges when not wrapping", () => {
    expect(stepPosition(order, 3, 1, { wrap: false })).toBe(-1);
    expect(stepPosition(order, 0, -1, { wrap: false })).toBe(-1);
  });

  it("skips unplayable songs", () => {
    const isSkippable = (id) => id === "b" || id === "c";
    expect(stepPosition(order, 0, 1, { isSkippable })).toBe(3);
    expect(stepPosition(order, 3, -1, { isSkippable })).toBe(0);
  });

  it("returns -1 when nothing is playable", () => {
    expect(stepPosition(order, 0, 1, { isSkippable: () => true })).toBe(-1);
    expect(stepPosition([], 0, 1)).toBe(-1);
  });

  it("finds the first playable song when starting before the list", () => {
    expect(stepPosition(order, -1, 1, { isSkippable: (id) => id === "a" })).toBe(1);
  });
});

describe("nextRepeatMode", () => {
  it("cycles off → all → one → off", () => {
    expect(nextRepeatMode("off")).toBe("all");
    expect(nextRepeatMode("all")).toBe("one");
    expect(nextRepeatMode("one")).toBe("off");
  });
});

describe("matchesQuery", () => {
  it("matches case- and accent-insensitively", () => {
    expect(matchesQuery("Om Namah Shivaya", "namah")).toBe(true);
    expect(matchesQuery("Café Bhajan", "cafe")).toBe(true);
    expect(matchesQuery("Hanuman Chalisa", "shiva")).toBe(false);
  });

  it("matches Devanagari titles", () => {
    expect(matchesQuery("ॐ नमः शिवाय", "शिवाय")).toBe(true);
  });

  it("treats an empty query as a match", () => {
    expect(matchesQuery("anything", "")).toBe(true);
    expect(matchesQuery("anything", "   ")).toBe(true);
  });
});
