import { useCallback, useEffect, useRef, useState } from "react";

const TOAST_DURATION_MS = 4000;

/** Short feedback messages that remove themselves after four seconds. */
export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const timers = useRef(new Map());

  const toast = useCallback((message) => {
    const id = ++nextId.current;
    setToasts((list) => [...list, { id, message }]);
    const timer = setTimeout(() => {
      setToasts((list) => list.filter((note) => note.id !== id));
      timers.current.delete(id);
    }, TOAST_DURATION_MS);
    timers.current.set(id, timer);
  }, []);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      for (const timer of activeTimers.values()) clearTimeout(timer);
      activeTimers.clear();
    };
  }, []);

  return { toasts, toast };
}
