import type { CSSProperties } from "react";
import styles from "@/app/verify-email/verifyEmail.module.css";

export default function CountdownRing({ secondsLeft, duration = 60 }: { secondsLeft: number; duration?: number }) {
  const total = Math.max(1, duration);
  const progress = Math.min(100, Math.max(0, ((total - secondsLeft) / total) * 100));
  const ringStyle = { "--timer-progress": `${progress}%` } as CSSProperties;

  return <span className={styles.timer} style={ringStyle} role="timer" aria-live="off">
    {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
  </span>;
}
