import { useCallback, useEffect, useRef, useState } from "react";

const TOAST_MS = 2600;
const MAX_TOASTS = 3;

/** Small, self-dismissing notifications. Returns `[toasts, showToast]`. */
export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Set());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const showToast = useCallback((message) => {
    const id = ++nextId.current;
    setToasts((current) => [...current.filter((t) => t.message !== message), { id, message }].slice(-MAX_TOASTS));

    const timer = setTimeout(() => {
      timers.current.delete(timer);
      setToasts((current) => current.filter((toast) => toast.id !== id));
    }, TOAST_MS);
    timers.current.add(timer);
  }, []);

  return [toasts, showToast];
}
