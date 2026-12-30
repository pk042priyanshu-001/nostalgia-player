import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PlayerState } from "../lib/youtubeApi";
import { PlayerController } from "./PlayerController";

const IDS = ["a", "b", "c"];

/** A controller with a stand-in for the YouTube player, ready to play. */
function startController() {
  const controller = new PlayerController({ playlistId: "test" });
  controller.yt = {
    setVolume: vi.fn(),
    mute: vi.fn(),
    unMute: vi.fn(),
    cueVideoById: vi.fn(),
    loadVideoById: vi.fn(),
    playVideo: vi.fn(),
    getPlayerState: () => PlayerState.UNSTARTED,
  };
  controller.startSession(IDS);
  return controller;
}

beforeEach(() => {
  vi.stubGlobal("window", { location: { search: "", pathname: "/", hash: "" } });
  vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("pressing play before the first song is cued", () => {
  it("starts the song once YouTube is ready for it", () => {
    const controller = startController();
    controller.play();
    controller.yt.playVideo.mockClear(); // YouTube ignores this early call

    controller.handleStateChange(PlayerState.CUED);
    expect(controller.yt.playVideo).toHaveBeenCalledOnce();
  });

  it("doesn't start by itself when play wasn't pressed", () => {
    const controller = startController();
    controller.handleStateChange(PlayerState.CUED);
    expect(controller.yt.playVideo).not.toHaveBeenCalled();
  });
});

describe("when YouTube refuses every song", () => {
  it("shows an error, and a new session gives every song another chance", () => {
    const controller = startController();
    controller.play();
    IDS.forEach(() => controller.handleError(150));
    expect(controller.getSnapshot().status).toBe("error");
    expect(controller.getSnapshot().error).toMatch(/VPN/);

    controller.startSession(IDS); // what "Try again" ends up doing
    expect(controller.getSnapshot()).toMatchObject({ status: "ready", unavailable: [] });

    controller.handleStateChange(PlayerState.CUED);
    controller.next();
    expect(controller.yt.loadVideoById).toHaveBeenLastCalledWith("b");
  });

  it("skips a single bad song and carries on", () => {
    const controller = startController();
    controller.play();
    controller.handleError(150);
    expect(controller.getSnapshot()).toMatchObject({ status: "ready", unavailable: ["a"] });
    expect(controller.yt.loadVideoById).toHaveBeenLastCalledWith("b");
  });
});
