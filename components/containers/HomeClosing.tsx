"use client";

import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import { useEffect, useRef, useState } from "react";
import { getLotteryLatestRounds } from "@/app/api/lottery";
import Image from "next/image";
import Link from "next/link";
import { handleNewsletterSubscribe } from "@/actions/subscribe-email";
import StoryData from "@/public/data/story-data";
import { Laurels } from "./lottery/WinnerShield";
import boardStyles from "./lottery/LotteryBoard.module.css";
import styles from "./HomeClosing.module.css";
import SiteFooter from "@/components/layout/footer/SiteFooter";

const benefits = [
    ["shield", "Secure & Reliable", "Manage your tickets and wallet from your account."],
    ["lightning", "Fast & Fair", "Check published winning numbers after each draw."],
    ["coins", "Exciting Rewards", "Explore the prizes available for each lottery."],
    ["headset", "Dedicated Support", "Reach our team for help with your account."],
];

const featuredStories = StoryData.slice(0, 4);
const featuredRating = (featuredStories.reduce((sum, story) => sum + story.stars, 0) / featuredStories.length).toFixed(1);

const heroLinks = [
    ["Published Draw Results", "/lottery-result"],
    ["Multiple Lottery Options", "#trending-lotteries-title"],
    ["Recent Lottery Winners", "/lottery-winner"],
    ["Customer Support", "/contact-us"],
    ["How It Works", "#how-it-works"],
    ["Referral Rewards", "#home-referral-title"],
];

export default function HomeClosing({ homeHref = "/", sectionsOnly = false }: { homeHref?: string; sectionsOnly?: boolean }) {
    const [recentGames, setRecentGames] = useState<[string, string][]>([]);
    useEffect(() => {
        if (sectionsOnly) return;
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
    }, [sectionsOnly]);
    const storiesRef = useRef<HTMLElement>(null);
    const [storyIndex, setStoryIndex] = useState(0);
    const story = featuredStories[storyIndex];
    const moveStory = (direction: number) => setStoryIndex((index) => (index + direction + featuredStories.length) % featuredStories.length);

    useHomeAutoplay(storiesRef, () => moveStory(1), featuredStories.length > 1, 30000);

    return (
        <div className={`${styles.closing} ${sectionsOnly ? styles.sectionsOnly : ""}`} data-home-closing>
            {!sectionsOnly && <section className={`container ${styles.heroSection}`} aria-labelledby="closing-lottery-title">
                <div className={`${styles.panel} ${styles.heroPanel}`}>
                    <div className={styles.heroArtwork} aria-hidden="true">
                        <span className={styles.carHalo} />
                        <span className={styles.ballHalo} />
                        <span className={styles.artCar}>
                            <Image src="/images/banner/closing-pieces/car.webp" alt="" fill sizes="(max-width: 767px) 76vw, 520px" />
                            <span className={`${styles.carWheel} ${styles.carWheelRear}`} />
                            <span className={`${styles.carWheel} ${styles.carWheelFront}`} />
                        </span>
                        <span className={styles.artWinner}><Image src="/images/banner/closing-pieces/winner.webp" alt="" fill sizes="(max-width: 767px) 64vw, 430px" /></span>
                        <span className={styles.artBallNine}><Image src="/images/banner/closing-pieces/ball-9.webp" alt="" fill sizes="(max-width: 767px) 23vw, 160px" /></span>
                        <span className={styles.artBallFive}><Image src="/images/banner/closing-pieces/ball-5.webp" alt="" fill sizes="(max-width: 767px) 17vw, 120px" /></span>
                        <span className={styles.artCoinStack}><Image src="/images/banner/closing-pieces/coins.webp" alt="" fill sizes="(max-width: 767px) 28vw, 190px" /></span>
                        <span className={styles.artTicket}><Image src="/images/banner/closing-pieces/ticket.webp" alt="" fill sizes="(max-width: 767px) 19vw, 130px" /></span>
                        <span className={styles.artCrownOne}><Image src="/images/banner/discover-crown.png" alt="" fill sizes="(max-width: 767px) 13vw, 90px" /></span>
                        <span className={styles.artCrownTwo}><Image src="/images/banner/discover-crown.png" alt="" fill sizes="(max-width: 767px) 10vw, 70px" /></span>
                        <span className={styles.artCrownThree}><Image src="/images/banner/discover-crown.png" alt="" fill sizes="(max-width: 767px) 8vw, 55px" /></span>
                        <span className={styles.artRibbonOne} /><span className={styles.artRibbonTwo} /><span className={styles.artRibbonThree} />
                    </div>
                    <div className={styles.heroCopy}>
                        <span className={styles.badge}><span className={styles.heroShield} aria-hidden="true"><i className="ti ti-check" /></span> Trusted by Lottery Players</span>
                        <div className={styles.headline}>
                            <Laurels />
                            <h2 id="closing-lottery-title"><span>Your Trusted</span> <span>Online <em>Lottery Platform</em></span></h2>
                            <Laurels right />
                        </div>
                        <p>Explore available lotteries, view official draw results, and access account support — all in one place.</p>
                        <div className={`${styles.heroReviewsFrame} ${boardStyles.animatedRimCard}`}>
                            <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                            <ul className={styles.heroReviews} aria-label="Featured testimonial ratings">
                                <li><span className={styles.goldIcon} data-icon="players" aria-hidden="true" /><span className={styles.reviewValue}><strong>{featuredStories.length}</strong><small>Featured Player Stories</small></span></li>
                                <li><span aria-hidden="true" className={styles.ratingStars}>★★★★★</span><span className={styles.reviewValue}><strong>{featuredRating}<small>/5</small></strong><small>Featured Rating</small></span></li>
                            </ul>
                        </div>
                        <ul className={styles.heroLinks}>
                            {heroLinks.map(([label, href]) => (
                                <li key={label}><Link href={href}><i className="ti ti-circle-check" aria-hidden="true" />{label}</Link></li>
                            ))}
                        </ul>
                        <div className={styles.actions}> 
                            <Link href="/lottery"><i className={`ti ti-player-play-filled ${styles.playIcon}`} aria-hidden="true" /> Play Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                            <Link href="#trending-lotteries-title"><span className={styles.goldIcon} data-icon="gamepad" aria-hidden="true" /> Explore Lottery</Link>
                        </div>
                    </div>
                </div>
            </section>}

            <div className={styles.proofBand}>
                <section className={`container ${styles.why}`} aria-labelledby="closing-benefits-title">
                    <div className={styles.whyHeading}>
                        <h2 id="closing-benefits-title" className={`${styles.badge} ${boardStyles.animatedRimCard}`}>
                            <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                            <span className={styles.goldIcon} data-icon="diamond" aria-hidden="true" /> Why Choose Zio Lottery?
                        </h2>
                    </div>
                    <div className={`${styles.benefitsFrame} ${boardStyles.animatedRimCard}`}>
                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                        <ul className={styles.benefits}>
                            {benefits.map(([icon, title, detail]) => (
                                <li key={title}>
                                    <span className={styles.goldIcon} data-icon={icon} aria-hidden="true" />
                                    <strong>{title}</strong><span>{detail}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </div>

            <div className={styles.storyBand} data-home-story-band>
                <section ref={storiesRef} className={`container ${styles.stories}`} aria-labelledby="closing-stories-title">
                    <div className={styles.panel}>
                        <div>
                            <span className={styles.badge}><i className="ti ti-message-circle" aria-hidden="true" /> Player Success Stories</span>
                            <h2 id="closing-stories-title"><span>Real Stories From</span> Our <em>Winning Players</em></h2>
                            <div className={styles.storyQuoteFrame}>
                            <figure className={styles.quote} aria-live="polite">
                                <div className={styles.stars} role="img" aria-label={`${story.stars} out of 5 stars`}>{"★".repeat(story.stars)}</div>
                                <blockquote>“{story.quote}”</blockquote>
                                <figcaption>
                                    <Image src={story.image} width={46} height={46} alt="" />
                                    <span><strong>{story.authorName}</strong><small>{story.authorRole}</small></span>
                                </figcaption>
                            </figure>
                            <nav className={`${styles.controls} ${styles.storySideControls}`} aria-label="Player stories">
                                <button type="button" onClick={() => moveStory(-1)} aria-label="Previous story"><i className="ti ti-chevron-left" aria-hidden="true" /></button>
                                <div>
                                    {featuredStories.map((item, index) => (
                                        <button key={item.id} type="button" onClick={() => setStoryIndex(index)} aria-label={`Story ${index + 1}`} aria-current={index === storyIndex ? "true" : undefined} />
                                    ))}
                                </div>
                                <button type="button" onClick={() => moveStory(1)} aria-label="Next story"><i className="ti ti-chevron-right" aria-hidden="true" /></button>
                            </nav>
                            </div>
                        </div>
                        <div className={styles.storyVisual}>
                            <div className={styles.storyArtwork} aria-hidden="true">
                                <span className={`${styles.storyPortrait} ${styles.storyPortraitMain}`}><Image src="/images/banner/story-pieces/featured-woman.webp" alt="" fill sizes="(max-width: 767px) 68vw, 470px" /></span>
                                <span className={`${styles.storyPortrait} ${styles.storyPortraitMan}`}><Image src="/images/banner/story-pieces/cheering-man.webp" alt="" fill sizes="(max-width: 767px) 25vw, 180px" /></span>
                                <span className={`${styles.storyPortrait} ${styles.storyPortraitWoman}`}><Image src="/images/banner/story-pieces/cheering-woman.webp" alt="" fill sizes="(max-width: 767px) 27vw, 190px" /></span>
                            </div>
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
                    <section className={`${styles.newsletter} ${boardStyles.animatedRimCard}`} aria-labelledby="closing-newsletter-title">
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
                        <div className={styles.newsletterGiftScene} aria-hidden="true">
                            <span className={styles.newsletterGift}><Image src="/images/banner/newsletter-pieces/gift.webp" alt="" fill sizes="(max-width: 767px) 28vw, 180px" /></span>
                            <span className={styles.newsletterTicket}><Image src="/images/banner/newsletter-pieces/ticket.webp" alt="" fill sizes="(max-width: 767px) 18vw, 140px" /><span className={styles.newsletterTicketText}>Zio Lottery</span></span>
                            <span className={`${styles.newsletterConfetti} ${styles.newsletterConfettiOne}`} />
                            <span className={`${styles.newsletterConfetti} ${styles.newsletterConfettiTwo}`} />
                            <span className={`${styles.newsletterConfetti} ${styles.newsletterConfettiThree}`} />
                        </div>
                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                    </section>
                </div>
            </div>

            {!sectionsOnly && <SiteFooter homeHref={homeHref} recentGames={recentGames} />}
        </div>
    );
}
