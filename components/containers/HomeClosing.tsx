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
    ["ti-trophy", "15M+", "Lottery Tickets Purchased"],
    ["ti-users", "350K+", "Players Worldwide"],
    ["ti-device-gamepad-2", "900K+", "Games Played Daily"],
    ["ti-gift", "10M+", "Lottery Rewards Paid"],
];

const benefits = [
    ["ti-shield-check", "Account Security", "Manage your tickets and wallet in your account."],
    ["ti-bolt", "Published Results", "Check winning numbers after a draw."],
    ["ti-coins", "Lottery Rewards", "Explore the prize details for each lottery."],
    ["ti-headset", "Dedicated Support", "Reach our team for help with your account."],
];

const footerGroups = [
    ["Quick Links", [["Home", "/"], ["About Us", "/about-us"], ["Winners", "/lottery-winner"], ["Results", "/lottery-result"]]],
    ["Lottery", [["Explore Games", "/lottery"], ["How It Works", "#how-it-works"], ["Refer & Earn", "#home-referral-title"]]],
    ["Support", [["Contact Us", "/contact-us"], ["Terms & Conditions", "/terms-conditions"], ["Privacy Policy", "/privacy-policy"]]],
] as const;

const featuredStories = StoryData.slice(0, 4);

export default function HomeClosing() {
    const [storyIndex, setStoryIndex] = useState(0);
    const story = featuredStories[storyIndex];
    const moveStory = (direction: number) => setStoryIndex((index) => (index + direction + featuredStories.length) % featuredStories.length);

    return (
        <div className={styles.closing}>
            <section className="container" aria-labelledby="closing-lottery-title">
                <div className={styles.panel}>
                    <Image className={styles.heroArt} src={winnerArt} alt="" sizes="(max-width: 767px) 90vw, 54vw" />
                    <div className={styles.heroCopy}>
                        <span className={styles.badge}><i className="ti ti-shield-check" aria-hidden="true" /> Zio Lottery</span>
                        <div className={styles.headline}>
                            <Laurels />
                            <h2 id="closing-lottery-title">Your Online <em>Lottery Platform</em></h2>
                            <Laurels right />
                        </div>
                        <p>Explore lottery games, review published results, and find help with your account in one place.</p>
                        <ul className={styles.heroLinks}>
                            <li><Link href="/lottery-result"><i className="ti ti-circle-check" aria-hidden="true" /> Published Results</Link></li>
                            <li><Link href="/lottery-winner"><i className="ti ti-circle-check" aria-hidden="true" /> Recent Winners</Link></li>
                            <li><Link href="#how-it-works"><i className="ti ti-circle-check" aria-hidden="true" /> How It Works</Link></li>
                            <li><Link href="/contact-us"><i className="ti ti-circle-check" aria-hidden="true" /> Customer Support</Link></li>
                        </ul>
                        <div className={styles.actions}>
                            <Link href="/lottery">Play Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                            <Link href="/lottery-result"><i className="ti ti-trophy" aria-hidden="true" /> View Results</Link>
                        </div>
                    </div>
                </div>
                <ul className={styles.metrics} aria-label="Lottery platform figures">
                    {metrics.map(([icon, value, label]) => (
                        <li key={label}><i className={`ti ${icon}`} aria-hidden="true" /><strong>{value}</strong><span>{label}</span></li>
                    ))}
                </ul>
            </section>

            <section className={`container ${styles.why}`} aria-labelledby="closing-benefits-title">
                <h2 id="closing-benefits-title" className={styles.badge}><i className="ti ti-diamond" aria-hidden="true" /> Why Choose Zio Lottery?</h2>
                <ul className={styles.benefits}>
                    {benefits.map(([icon, title, detail]) => (
                        <li key={title}><i className={`ti ${icon}`} aria-hidden="true" /><strong>{title}</strong><span>{detail}</span></li>
                    ))}
                </ul>
            </section>

            <section className={`container ${styles.stories}`} aria-labelledby="closing-stories-title">
                <div className={styles.panel}>
                    <div>
                        <span className={styles.badge}><i className="ti ti-message-circle" aria-hidden="true" /> Player Success Stories</span>
                        <h2 id="closing-stories-title">Real Stories From Our <em>Winning Players</em></h2>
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
                    <Image className={styles.storiesArt} src={storiesArt} alt="" sizes="(max-width: 767px) 90vw, 46vw" />
                </div>
            </section>

            <div className="container">
                <section className={styles.newsletter} aria-labelledby="closing-newsletter-title">
                    <i className="ti ti-mail" aria-hidden="true" />
                    <div>
                        <h2 id="closing-newsletter-title">Stay Connected With <em>Zio Lottery</em></h2>
                        <p>Get lottery updates, draw results, and news in your inbox.</p>
                        <form action={handleNewsletterSubscribe}>
                            <label className="visually-hidden" htmlFor="home-newsletter-email">Email address</label>
                            <input id="home-newsletter-email" name="subscribe-email" type="email" placeholder="Enter your email address" autoComplete="email" required />
                            <button type="submit" aria-label="Subscribe to newsletter"><i className="ti ti-arrow-right" aria-hidden="true" /></button>
                        </form>
                    </div>
                    <i className="ti ti-gift" aria-hidden="true" />
                </section>
            </div>

            <footer className={styles.footer}>
                <div className="container">
                    <div className={styles.footerGrid}>
                        <div className={styles.brand}>
                            <Link href="/"><Image src={logo} width={145} alt="Zio Lottery home" /></Link>
                            <p>Explore online lotteries, check draw results, and see the latest winners.</p>
                        </div>
                        {footerGroups.map(([label, links]) => (
                            <nav key={label} aria-label={label}>
                                <h2>{label}</h2>
                                <ul>{links.map(([text, href]) => <li key={text}><Link href={href}>{text}</Link></li>)}</ul>
                            </nav>
                        ))}
                        <div>
                            <h2>Get In Touch</h2>
                            <ul>
                                <li><Link href="/contact-us"><i className="ti ti-mail" aria-hidden="true" /> Contact Our Team</Link></li>
                                <li><Link href="/dashboard/support"><i className="ti ti-headset" aria-hidden="true" /> Account Support</Link></li>
                            </ul>
                        </div>
                    </div>
                    <div className={styles.legal}>
                        <span><i className="ti ti-shield-check" aria-hidden="true" /> Play Responsibly</span>
                        <Link href="/terms-conditions">Terms &amp; Conditions</Link>
                        <Link href="/privacy-policy">Privacy Policy</Link>
                    </div>
                    <p className={styles.copyright}>© {new Date().getFullYear()} Zio Lottery. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
