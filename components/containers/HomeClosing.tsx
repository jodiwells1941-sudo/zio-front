"use client";

import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import { useEffect, useRef, useState } from "react";
import { getLotteryLatestRounds } from "@/app/api/lottery";
import Image from "next/image";
import Link from "next/link";
import { handleNewsletterSubscribe } from "@/actions/subscribe-email";
import winnerArt from "@/public/images/banner/home-closing-winner.webp";
import storiesArt from "@/public/images/banner/home-closing-stories.webp";
import logo from "@/public/images/logo.png";
import StoryData from "@/public/data/story-data";
import { Laurels } from "./lottery/WinnerShield";
import styles from "./HomeClosing.module.css";

const benefits = [
    ["shield", "Secure & Reliable", "Manage your tickets and wallet from your account."],
    ["lightning", "Fast & Fair", "Check published winning numbers after each draw."],
    ["coins", "Exciting Rewards", "Explore the prizes available for each lottery."],
    ["headset", "Dedicated Support", "Reach our team for help with your account."],
];

const footerGroups = [
    ["Quick Links", [["Home", "/"], ["Play Now", "/lottery"], ["Results", "/lottery-result"], ["Winners", "/lottery-winner"], ["Promotions", null]]],
    ["Lottery", []],
    ["Support", [["Help Center", "/dashboard/support"], ["Contact Us", "/contact-us"], ["FAQ", null], ["Terms & Conditions", "/terms-conditions"], ["Privacy Policy", "/privacy-policy"]]],
] as const;

const publicSite = encodeURIComponent("https://ziolottery.com/");
const shareLinks = [
    ["fa-brands fa-facebook-f", "Share on Facebook", `https://www.facebook.com/sharer/sharer.php?u=${publicSite}`],
    ["fa-brands fa-x-twitter", "Share on X", `https://x.com/intent/tweet?url=${publicSite}`],
    ["fa-brands fa-telegram", "Share on Telegram", `https://t.me/share/url?url=${publicSite}`],
    ["fa-brands fa-youtube", "YouTube", null],
    ["fa-brands fa-instagram", "Instagram", null],
] as const;

const featuredStories = StoryData.slice(0, 4);
const featuredRating = (featuredStories.reduce((sum, story) => sum + story.stars, 0) / featuredStories.length).toFixed(1);

const heroLinks = [
    ["Published Draw Results", "/lottery-result"],
    ["Multiple Lottery Games", "#trending-lotteries-title"],
    ["Recent Lottery Winners", "/lottery-winner"],
    ["Customer Support", "/contact-us"],
    ["How It Works", "#how-it-works"],
    ["Referral Rewards", "#home-referral-title"],
];

export default function HomeClosing({ homeHref = "/" }: { homeHref?: string }) {
    const [recentGames, setRecentGames] = useState<[string, string][]>([]);
    useEffect(() => {
        let active = true;
        void getLotteryLatestRounds().then((response) => {
            const rounds = response?.data?.data;
            if (!active || !Array.isArray(rounds)) return;
            const games = new Map<string, string>();
            for (const round of rounds) {
                const name = typeof round.lottery?.name === "string" ? round.lottery.name
                    : typeof round.name === "string" ? round.name.replace(/\s*[-–]\s*Round\s+\d+\s*$/i, "") : "";
                if (name && typeof round.slug === "string" && !games.has(name)) {
                    games.set(name, `/lottery-details/${encodeURIComponent(round.slug)}`);
                }
                if (games.size === 5) break;
            }
            setRecentGames([...games]);
        }).catch(() => { if (active) setRecentGames([]); });
        return () => { active = false; };
    }, []);
    const storiesRef = useRef<HTMLElement>(null);
    const [storyIndex, setStoryIndex] = useState(0);
    const story = featuredStories[storyIndex];
    const moveStory = (direction: number) => setStoryIndex((index) => (index + direction + featuredStories.length) % featuredStories.length);

    useHomeAutoplay(storiesRef, () => moveStory(1), featuredStories.length > 1, 8500);

    return (
        <div className={styles.closing} data-home-closing>
            <section className={`container ${styles.heroSection}`} aria-labelledby="closing-lottery-title">
                <div className={`${styles.panel} ${styles.heroPanel}`}>
                    <Image className={styles.heroArt} data-home-float src={winnerArt} alt="" sizes="(max-width: 767px) 90vw, (max-width: 1399px) 43vw, 625px" />
                    <div className={styles.heroCopy}>
                        <span className={styles.badge}><span className={styles.heroShield} aria-hidden="true"><i className="ti ti-check" /></span> Trusted by Lottery Players</span>
                        <div className={styles.headline}>
                            <Laurels />
                            <h2 id="closing-lottery-title"><span>Your Trusted</span> <span>Online <em>Lottery Platform</em></span></h2>
                            <Laurels right />
                        </div>
                        <p>Explore lottery games, review published results, and find help with your account in one place.</p>
                        <ul className={styles.heroReviews} aria-label="Featured testimonial ratings">
                            <li><span className={styles.goldIcon} data-icon="players" aria-hidden="true" /><span className={styles.reviewValue}><strong>{featuredStories.length}</strong><small>Featured Player Stories</small></span></li>
                            <li><span aria-hidden="true" className={styles.ratingStars}>★★★★★</span><span className={styles.reviewValue}><strong>{featuredRating}<small>/5</small></strong><small>Featured Rating</small></span></li>
                        </ul>
                        <ul className={styles.heroLinks}>
                            {heroLinks.map(([label, href]) => (
                                <li key={label}><Link href={href}><i className="ti ti-circle-check" aria-hidden="true" />{label}</Link></li>
                            ))}
                        </ul>
                        <div className={styles.actions}>
                            <Link href="/lottery"><i className={`ti ti-player-play-filled ${styles.playIcon}`} aria-hidden="true" /> Play Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                            <Link href="#trending-lotteries-title"><span className={styles.goldIcon} data-icon="gamepad" aria-hidden="true" /> Explore Games</Link>
                        </div>
                    </div>
                </div>
            </section>

            <div className={styles.proofBand}>
                <section className={`container ${styles.why}`} aria-labelledby="closing-benefits-title">
                    <div className={styles.whyHeading}>
                        <h2 id="closing-benefits-title" className={styles.badge}><span className={styles.goldIcon} data-icon="diamond" aria-hidden="true" /> Why Choose Zio Lottery?</h2>
                    </div>
                    <ul className={styles.benefits}>
                        {benefits.map(([icon, title, detail]) => (
                            <li key={title}>
                                <span className={styles.goldIcon} data-icon={icon} aria-hidden="true" />
                                <strong>{title}</strong><span>{detail}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>

            <div className={styles.storyBand} data-home-story-band>
                <section ref={storiesRef} className={`container ${styles.stories}`} aria-labelledby="closing-stories-title">
                    <div className={styles.panel}>
                        <div>
                            <span className={styles.badge}><i className="ti ti-message-circle" aria-hidden="true" /> Player Success Stories</span>
                            <h2 id="closing-stories-title"><span>Real Stories From</span> Our <em>Winning Players</em></h2>
                            <figure className={styles.quote} aria-live="polite">
                                <div className={styles.stars} role="img" aria-label={`${story.stars} out of 5 stars`}>{"★".repeat(story.stars)}</div>
                                <blockquote>“{story.quote}”</blockquote>
                                <figcaption>
                                    <Image src={story.image} width={46} height={46} alt="" />
                                    <span><strong>{story.authorName}</strong><small>{story.authorRole}</small></span>
                                </figcaption>
                            </figure>
                            <nav className={styles.controls} aria-label="Player stories">
                                <button type="button" onClick={() => moveStory(-1)} aria-label="Previous story"><i className="ti ti-chevron-left" aria-hidden="true" /></button>
                                <div>
                                    {featuredStories.map((item, index) => (
                                        <button key={item.id} type="button" onClick={() => setStoryIndex(index)} aria-label={`Story ${index + 1}`} aria-current={index === storyIndex ? "true" : undefined} />
                                    ))}
                                </div>
                                <button type="button" onClick={() => moveStory(1)} aria-label="Next story"><i className="ti ti-chevron-right" aria-hidden="true" /></button>
                            </nav>
                        </div>
                        <div className={styles.storyVisual}>
                            <Image className={styles.storiesArt} data-home-float src={storiesArt} alt="" sizes="(max-width: 767px) 90vw, 46vw" />
                            <div className={styles.storySeal}>
                                <Laurels />
                                <span><strong>{featuredRating}<small>/5</small></strong> Featured Rating</span>
                                <Laurels right />
                            </div>
                            <div className={styles.reviewSummary}>
                                <span>Avg. Review Rating <strong>{featuredRating}/5</strong></span>
                                <div><progress max={5} value={Number(featuredRating)} aria-label="Featured average rating out of 5" /><small>{featuredStories.length} featured stories</small></div>
                            </div>
                        </div>
                    </div>
                </section>

                <div className="container">
                    <section className={styles.newsletter} aria-labelledby="closing-newsletter-title">
                        <span className={styles.newsletterArt} aria-hidden="true" />
                        <div>
                            <h2 id="closing-newsletter-title">Stay Connected With <em>Zio Lottery</em></h2>
                            <p>Get lottery updates, draw results, and news in your inbox.</p>
                            <form action={handleNewsletterSubscribe}>
                                <label className="visually-hidden" htmlFor="home-newsletter-email">Email address</label>
                                <i className="ti ti-mail" aria-hidden="true" />
                                <input id="home-newsletter-email" name="subscribe-email" type="email" placeholder="Enter your email address" autoComplete="email" required />
                                <button type="submit" aria-label="Subscribe to newsletter"><i className="ti ti-arrow-right" aria-hidden="true" /></button>
                            </form>
                        </div>
                        <span className={styles.newsletterArt} aria-hidden="true" />
                    </section>
                </div>
            </div>

            <footer className={styles.footer}>
                <div className="container">
                    <div className={styles.footerGrid}>
                        <div className={styles.brand}>
                            <Link href={homeHref} className={styles.wordmark}>
                                <Image src={logo} width={192} alt="Zio Lottery home" />
                            </Link>
                            <p>A trusted and secure online lottery platform offering exciting games, fair draws, and real rewards for players worldwide.</p>
                            <ul className={styles.socials} aria-label="Share Zio Lottery">
                                {shareLinks.map(([icon, label, href]) => (
                                    <li key={label}>
                                        {href ? <a href={href} aria-label={label}><i className={icon} aria-hidden="true" /></a>
                                            : <span role="img" aria-label={label}><i className={icon} aria-hidden="true" /></span>}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        {footerGroups.map(([label, links]) => (
                            <nav key={label} aria-label={label}>
                                <h2>{label}</h2>
                                <ul>{(label === "Lottery" ? (recentGames.length ? recentGames : [["Explore All Games", "/lottery"]]) : links).map(([text, href]) => <li key={text}>{href ? <Link href={href === "/" ? homeHref : href}>{text}</Link> : text}</li>)}</ul>
                            </nav>
                        ))}
                        <div className={styles.contact}>
                            <h2>Get In Touch</h2>
                            <ul>
                                <li><span><i className="fa-solid fa-phone" aria-hidden="true" /> +880 1234 567 890</span></li>
                                <li><span><i className="fa-solid fa-envelope" aria-hidden="true" /> support@ziolottery.com</span></li>
                                <li><Link href="/"><i className="fa-solid fa-globe" aria-hidden="true" /> www.ziolottery.com</Link></li>
                                <li><Link href="/dashboard/support"><i className="fa-solid fa-headset" aria-hidden="true" /> 24/7 Customer Support</Link></li>
                            </ul>
                        </div>
                    </div>
                    <div className={styles.legal}>
                        <ul className={styles.trustBadges} aria-label="Platform information">
                            <li><i className="fa-solid fa-shield-halved" aria-hidden="true" /> <span>SSL Secured</span></li>
                            <li><i className="fa-solid fa-award" aria-hidden="true" /> <span>Licensed Platform</span></li>
                            <li><strong className={styles.ageBadge}>18+</strong> <span>Play Responsibly</span></li>
                        </ul>
                        <nav className={styles.policyLinks} aria-label="Policies">
                            <Link href="/terms-conditions">Terms &amp; Conditions</Link>
                            <Link href="/privacy-policy">Privacy Policy</Link>
                            <span>Eligibility Policy</span>
                        </nav>
                    </div>
                    <p className={styles.copyright}>© 2025 Zio Lottery. All Rights Reserved.</p>
                </div>
            </footer>
        </div>
    );
}
