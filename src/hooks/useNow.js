import { useEffect, useState } from "react";

/** Current timestamp, refreshed every `intervalMs` while `active`. */
export function useNow(active, intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const id = setInterval(tick, intervalMs);
    tick();
    return () => clearInterval(id);
  }, [active, intervalMs]);

  return now;
}
