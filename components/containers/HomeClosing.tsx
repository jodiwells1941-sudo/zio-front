"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { handleNewsletterSubscribe } from "@/actions/subscribe-email";
import winnerArt from "@/public/images/banner/home-closing-winner.webp";
import storiesArt from "@/public/images/banner/home-closing-stories.webp";
import logo from "@/public/images/logo.png";
import StoryData from "@/public/data/story-data";
import { Laurels } from "./lottery/WinnerShield";
import styles from "./HomeClosing.module.css";

const metrics = [
    ["fa-trophy", "15M+", "Lottery Tickets Purchased"],
    ["fa-users", "350K+", "Players Worldwide"],
    ["fa-gamepad", "900K+", "Games Played Daily"],
    ["fa-gift", "10M+", "Rewards Distributed"],
];

const benefits = [
    ["fa-shield-halved", "Account Security", "Manage your tickets and wallet in your account."],
    ["fa-bolt", "Published Results", "Check winning numbers after a draw."],
    ["fa-coins", "Lottery Rewards", "Explore the prize details for each lottery."],
    ["fa-headset", "Dedicated Support", "Reach our team for help with your account."],
];

const footerGroups = [
    ["Quick Links", [["Home", "/"], ["Play Now", "/lottery"], ["Results", "/lottery-result"], ["Winners", "/lottery-winner"], ["Promotions", null]]],
    ["Games", [["Daily Lotto", null], ["Jackpot", null], ["Scratch & Win", null], ["Lucky Draw", null], ["More Games", "/lottery"]]],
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

export default function HomeClosing() {
    const [storyIndex, setStoryIndex] = useState(0);
    const story = featuredStories[storyIndex];
    const moveStory = (direction: number) => setStoryIndex((index) => (index + direction + featuredStories.length) % featuredStories.length);

    return (
        <div className={styles.closing}>
            <section className={`container ${styles.heroSection}`} aria-labelledby="closing-lottery-title">
                <div className={`${styles.panel} ${styles.heroPanel}`}>
                    <Image className={styles.heroArt} src={winnerArt} alt="" sizes="(max-width: 767px) 90vw, (max-width: 1399px) 43vw, 625px" />
                    <div className={styles.heroCopy}>
                        <span className={styles.badge}><i className="ti ti-shield-check" aria-hidden="true" /> Trusted by Lottery Players</span>
                        <div className={styles.headline}>
                            <Laurels />
                            <h2 id="closing-lottery-title"><span>Your Trusted</span> Online <em>Lottery Platform</em></h2>
                            <Laurels right />
                        </div>
                        <p>Explore lottery games, review published results, and find help with your account in one place.</p>
                        <ul className={styles.heroReviews} aria-label="Featured testimonial ratings">
                            <li><i className="ti ti-users" aria-hidden="true" /><span><strong>{featuredStories.length}</strong><small>Featured Player Stories</small></span></li>
                            <li><span aria-hidden="true" className={styles.ratingStars}>★★★★★</span><span><strong>{featuredRating}<small>/5</small></strong><small>Featured Rating</small></span></li>
                        </ul>
                        <ul className={styles.heroLinks}>
                            {heroLinks.map(([label, href]) => (
                                <li key={label}><Link href={href}><i className="ti ti-circle-check" aria-hidden="true" />{label}</Link></li>
                            ))}
                        </ul>
                        <div className={styles.actions}>
                            <Link href="/lottery"><i className="ti ti-player-play" aria-hidden="true" /> Play Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                            <Link href="#trending-lotteries-title"><i className="ti ti-device-gamepad-2" aria-hidden="true" /> Explore Games</Link>
                        </div>
                    </div>
                </div>
                <ul className={styles.metrics} aria-label="Lottery platform figures">
                    {metrics.map(([icon, value, label]) => (
                        <li key={label}><i className={`fa-solid ${icon}`} aria-hidden="true" /><strong>{value}</strong><span>{label}</span></li>
                    ))}
                </ul>
            </section>

            <section className={`container ${styles.why}`} aria-labelledby="closing-benefits-title">
                <div className={styles.whyHeading}>
                    <h2 id="closing-benefits-title" className={styles.badge}><i className="fa-solid fa-gem" aria-hidden="true" /> Why Choose Zio Lottery?</h2>
                </div>
                <ul className={styles.benefits}>
                    {benefits.map(([icon, title, detail]) => (
                        <li key={title}><i className={`fa-solid ${icon}`} aria-hidden="true" /><strong>{title}</strong><span>{detail}</span></li>
                    ))}
                </ul>
            </section>

            <div className={styles.storyBand}>
                <section className={`container ${styles.stories}`} aria-labelledby="closing-stories-title">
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
                            <Image className={styles.storiesArt} src={storiesArt} alt="" sizes="(max-width: 767px) 90vw, 46vw" />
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
                            <Link href="/" className={styles.wordmark}>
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
                                <ul>{links.map(([text, href]) => <li key={text}>{href ? <Link href={href}>{text}</Link> : text}</li>)}</ul>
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
                        <span><i className="fa-solid fa-shield-halved" aria-hidden="true" /> SSL Secured</span>
                        <span><i className="fa-solid fa-award" aria-hidden="true" /> Licensed Platform</span>
                        <span><strong className={styles.ageBadge}>18+</strong> Play Responsibly</span>
                        <Link href="/terms-conditions">Terms &amp; Conditions</Link>
                        <Link href="/privacy-policy">Privacy Policy</Link>
                        <span>Eligibility Policy</span>
                    </div>
                    <p className={styles.copyright}>© 2025 Zio Lottery. All Rights Reserved.</p>
                </div>
            </footer>
        </div>
    );
}
