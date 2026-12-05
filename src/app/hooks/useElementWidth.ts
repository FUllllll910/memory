import { useCallback, useEffect, useRef, useState } from 'react';

// Measure the actual image surface, including when it mounts after a scan step.
export function useElementWidth() {
  const ref = useRef<HTMLDivElement | null>(null);
  const observer = useRef<ResizeObserver | null>(null);
  const [width, setWidth] = useState(0);
  const setElement = useCallback((element: HTMLDivElement | null) => {
    observer.current?.disconnect();
    ref.current = element;
    if (!element) return;
    setWidth(element.clientWidth);
    observer.current = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.current.observe(element);
  }, []);
  useEffect(() => () => observer.current?.disconnect(), []);
  return { ref, setElement, width };
}
