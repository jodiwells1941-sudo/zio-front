import dynamic from "next/dynamic";
import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import logo from "@/public/images/logo.png";
import AuthenticationSection from "@/components/containers/AuthenticationSection";
import FooterFour from "@/components/layout/footer/FooterFour";
import styles from "./signIn.module.css";
const ClientWrapper = dynamic(
	() => import("@/components/widgets/ClientWrapper")
);

export const generateMetadata = async (): Promise<Metadata> => ({
	title: "Sign In | Zio Lottery – Online Lottery Platform",
	description:
		"Welcome to Zio Lottery – the ultimate online lottery experience.",
	keywords: ["crypto gaming", "lottery", "lotto", "zio", "jio", "gio", "ziolottery", "jiolottery", "giolottery", "Zio Lottery", "casino", "blockchain"],
	openGraph: {
		title: "Official Zio Lottery – Secure Online Lottery Platform",
		description: "Experience seamless blockchain - based gaming and lotteries.",
		url: "https://ziolottery.com/",
		siteName: "Zio Lottery",
		images: [
			{
				url: "/images/og-image.png",
				width: 1200,
				height: 630,
				alt: "Lottery img",
			},
		],
		type: "website",
	},
	twitter: { card: "summary_large_image" },
});

const page = () => {	

	return (
		<div className={`page-wrapper ${styles.page} ${styles.signInPage}`}>
			<header className={styles.authHeader}>
                <div className="container">
                    <Link href="/" className={styles.referenceLogo} aria-label="Zio Lottery home"><Image src={logo} alt="Zio Lottery" width={150} style={{ height: "auto" }} priority /></Link>
                    <Link href="/" className={styles.backHome}>← <span>Back To Home</span></Link>
                </div>
            </header>
			<AuthenticationSection />
			<FooterFour />
			<ClientWrapper />
		</div>
	);
};

export default page;
