import { describe, expect, it } from "vitest";
import { DEFAULT_WALLPAPER_ID, WALLPAPERS, findWallpaper } from "./wallpapers";

describe("wallpapers", () => {
  it("has unique ids and includes the default", () => {
    const ids = WALLPAPERS.map((w) => w.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain(DEFAULT_WALLPAPER_ID);
  });

  it("gives every wallpaper a thumbnail, name and deity", () => {
    for (const w of WALLPAPERS) {
      expect(w.thumb, `${w.id} thumbnail`).toBeTruthy();
      expect(w.name).toBeTruthy();
      expect(w.deity).toBeTruthy();
    }
  });

  it("gives every painting an image file, a credit and a source link", () => {
    for (const w of WALLPAPERS.filter((w) => !w.original)) {
      expect(w.src, `${w.id} image`).toBeTruthy();
      expect(w.credit, `${w.id} credit`).toBeTruthy();
      expect(w.source, `${w.id} source`).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/);
    }
  });

  it("falls back to the first wallpaper for unknown ids", () => {
    expect(findWallpaper("does-not-exist").id).toBe(WALLPAPERS[0].id);
    expect(findWallpaper("lakshmi").id).toBe("lakshmi");
  });
});
