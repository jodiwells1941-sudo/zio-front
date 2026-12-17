import Image from "next/image";
import artwork from "@/public/images/lottery/lottery-crown-base.webp";
import trophy from "@/public/images/lottery/first-place-trophy.png";
import styles from "./WinnerCardArtwork.module.css";

export default function WinnerCardArtwork({ firstPlace }: { firstPlace: boolean }) {
  return (
    <div className={firstPlace ? `${styles.artwork} ${styles.firstPlace}` : styles.artwork} aria-hidden="true">
      <Image
        src={artwork}
        alt=""
        className={styles.image}
        sizes="(max-width: 650px) 100vw, (max-width: 1100px) 50vw, 33vw"
      />
      {firstPlace && (
        <Image src={trophy} alt="" className={styles.trophy} sizes="180px" />
      )}
    </div>
  );
}
