import type { Metadata } from "next";
import HomePage from "../HomePage";

export const metadata: Metadata = {
    title: "Zio Lottery | Home",
    description: "Browse featured draws, see the latest lottery results, and explore Zio Lottery.",
    alternates: { canonical: "https://ziolottery.com/home/" },
};

export default function Page() {
    return <HomePage refreshed />;
}
