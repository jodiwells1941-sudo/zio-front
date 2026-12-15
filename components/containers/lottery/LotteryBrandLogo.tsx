"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "./LotteryBoard.module.css";

export default function LotteryBrandLogo({ src, name }: { src?: string | null; name?: string | null }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const hasLogo = !!src && !/\/storage\/?$/.test(src) && failedSrc !== src;

  return (
    <div className={`${styles.brandLogo} ${hasLogo ? styles.dynamicBrandLogo : ""}`} aria-label={name || "Zio Lottery"}>
      {hasLogo && src ? (
        <Image src={src} alt={name || "Lottery logo"} width={170} height={105} unoptimized onError={() => setFailedSrc(src)} />
      ) : (
        <><i className="fa-solid fa-crown" aria-hidden="true" /><strong>ZIO</strong><span>LOTTERY</span></>
      )}
    </div>
  );
}
