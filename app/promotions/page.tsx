import type { Metadata } from "next";
import Header from "@/components/layout/header/Header";
import SiteFooter from "@/components/layout/footer/SiteFooter";
import ClientWrapper from "@/components/widgets/ClientWrapper";
import PromotionsExperience from "./PromotionsExperience";
import styles from "./promotions.module.css";

export const metadata: Metadata = {
  title: "Promotions | Zio Lottery",
  description: "Explore themed campaigns and offers in the free Zio Lottery demo. No purchases or prizes.",
};

export default function PromotionsPage() {
  return (
    <div className={`page-wrapper ${styles.page}`}>
      <Header />
      <PromotionsExperience />
      <SiteFooter />
      <ClientWrapper />
    </div>
  );
}
