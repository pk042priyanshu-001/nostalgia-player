import { useEffect, useState, useSyncExternalStore } from "react";
import { PlayerController } from "../player/PlayerController";

/**
 * Creates one PlayerController for the app, mounts the hidden YouTube player
 * into `hostRef`, and returns `[controller, state]`.
 */
export function usePlayer(playlistId, hostRef) {
  const [controller] = useState(() => new PlayerController({ playlistId }));
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot);

  useEffect(() => {
    controller.mount(hostRef.current);
    const save = () => controller.savePosition();
    window.addEventListener("pagehide", save);
    return () => {
      window.removeEventListener("pagehide", save);
      controller.destroy();
    };
  }, [controller, hostRef]);

  return [controller, state];
}
