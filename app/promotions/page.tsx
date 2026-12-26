import type { Metadata } from "next";
import Header from "@/components/layout/header/Header";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import styles from "./promotions.module.css";

export const metadata: Metadata = {
  title: "Promotions | Zio Lottery",
  description: "Updates from Zio Lottery.",
};

export default function PromotionsPage() {
  return (
    <div className={styles.page}>
      <Header />
      <main className={styles.main}>
        <div className={styles.content}>
          <h1>Promotions</h1>
          <p>Updates will appear here when available.</p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
