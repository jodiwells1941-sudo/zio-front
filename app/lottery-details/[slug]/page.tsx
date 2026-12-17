
import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Header from "@/components/layout/header/Header";
import Breadcrumb from "@/components/layout/banner/Breadcrumb";
import FooterTwo from "@/components/layout/footer/FooterTwo";
import LotteryDetails from "@/components/containers/lottery/LotteryDetails";
import styles from "./page.module.css";

const ClientWrapper = dynamic(
  () => import("@/components/widgets/ClientWrapper")
);

export const generateMetadata = async (): Promise<Metadata> => ({
  title: "Lottery Details | Zio Lottery",
  description: "View lottery prizes, draw times, winning numbers, and ticket information.",
  keywords: ["lottery details", "lottery prizes", "draw results", "Zio Lottery"],
});

// Accept params as a prop
const page = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;

  return (
    <div className="page-wrapper a-cursor">
      <Header />
      <Breadcrumb title="Lottery Details" />
      <main className={styles.detailsContent}>
        <LotteryDetails slug={slug} publicMode />
      </main>
      <FooterTwo />
      <ClientWrapper />
    </div>
  );
};

export default page;
