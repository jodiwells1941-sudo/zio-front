"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./dashboardHome.module.css";

export default function DashboardCardSlider({ label, children }: { label: string; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLElement | null>(null);
  const [count, setCount] = useState(0);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!root.current) return;
    const container = root.current;
    const readPosition = () => {
      const track = trackRef.current;
      if (!track) return;
      const bounds = track.getBoundingClientRect();
      const rtl = getComputedStyle(track).direction === "rtl";
      let index = 0;
      let closest = Infinity;
      Array.from(track.children).forEach((slide, i) => {
        const box = slide.getBoundingClientRect();
        const distance = Math.abs(rtl ? box.right - bounds.right : box.left - bounds.left);
        if (distance < closest) {
          closest = distance;
          index = i;
        }
      });
      setActive(index);
    };

    const sync = () => {
      const track = container.querySelector<HTMLElement>("[data-dashboard-card-track]");
      if (trackRef.current !== track) {
        trackRef.current?.removeEventListener("scroll", readPosition);
        trackRef.current = track;
        track?.addEventListener("scroll", readPosition, { passive: true });
      }
      setCount(track?.children.length ?? 0);
      readPosition();
    };

    const observer = new MutationObserver(sync);
    observer.observe(container, { childList: true, subtree: true });
    window.addEventListener("resize", readPosition);
    sync();
    return () => {
      observer.disconnect();
      trackRef.current?.removeEventListener("scroll", readPosition);
      window.removeEventListener("resize", readPosition);
    };
  }, []);

  const goTo = (index: number) => {
    const track = trackRef.current;
    const slide = track?.children[index];
    if (!track || !slide) return;
    const rtl = getComputedStyle(track).direction === "rtl";
    const origin = track.getBoundingClientRect();
    const target = slide.getBoundingClientRect();
    track.scrollBy({
      left: rtl ? target.right - origin.right : target.left - origin.left,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <div ref={root} className={styles.cardSlider}>
      {children}
      {count > 1 && (
        <div className={styles.sliderControls} role="group" aria-label={`Browse ${label}`}>
          <button type="button" className={styles.sliderArrow} aria-label={`Previous ${label} card`} disabled={active === 0} onClick={() => goTo(active - 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 3-5 5 5 5" /></svg>
          </button>
          <div className={styles.sliderDots}>
            {Array.from({ length: count }, (_, index) => (
              <button key={index} type="button" aria-label={`Show ${label} card ${index + 1} of ${count}`}
                aria-current={index === active ? "true" : undefined} onClick={() => goTo(index)} />
            ))}
          </div>
          <button type="button" className={styles.sliderArrow} aria-label={`Next ${label} card`} disabled={active >= count - 1} onClick={() => goTo(active + 1)}>
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
