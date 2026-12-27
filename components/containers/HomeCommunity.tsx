"use client";

import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import StoryData from "@/public/data/story-data";
import { useAuth } from "@/hooks/useAuth";
import { Laurels } from "./lottery/WinnerShield";
import boardStyles from "./lottery/LotteryBoard.module.css";
import styles from "./HomeCommunity.module.css";

const pageSize = 6;
const pageCount = Math.ceil(StoryData.length / pageSize);
const reviewerCount = new Set(StoryData.map((review) => review.authorName)).size;
const average = StoryData.reduce((sum, review) => sum + review.stars, 0) / StoryData.length;
const referralSteps = [
    ["fa-ticket", "Invite Friends", "Share your referral link."],
    ["fa-users", "They Join & Play", "Friends register and play."],
    ["fa-gift", "Get Rewarded", "Track eligible rewards in your dashboard."],
];

export default function HomeCommunity() {
    const reviewsRef = useRef<HTMLElement>(null);
    const [page, setPage] = useState(0);
    useHomeAutoplay(reviewsRef, () => setPage((index) => (index + 1) % pageCount), pageCount > 1, 9000);
    const { isLoggedIn } = useAuth();
    const affiliatePath = "/dashboard/affiliate/";
    const inviteUrl = isLoggedIn ? affiliatePath : `/sign-in?redirect=${encodeURIComponent(affiliatePath)}`;
    const reviews = StoryData.slice(page * pageSize, (page + 1) * pageSize);

    return (
        <div className={styles.community} data-home-community>
            <section ref={reviewsRef} className={styles.testimonials} aria-labelledby="home-testimonials-title">
                <div className="container">
                    <header className={styles.header}>
                        <div className={styles.testimonialBadge}><span className={styles.badge}><i className="fa-solid fa-comment-dots" aria-hidden="true" /> Player Testimonials</span></div>
                        <div className={styles.heading}>
                            <Laurels />
                            <h2 id="home-testimonials-title">What Our <em>Players</em> Say</h2>
                            <Laurels right />
                        </div>
                        <p>Hear from our community and explore featured experiences from Zio Lottery players.</p>
                    </header>
                    <div className={`${styles.statsFrame} ${boardStyles.animatedRimCard}`}>
                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                        <ul className={styles.stats} aria-label="Testimonial highlights">
                            <li><i className="fa-solid fa-users" aria-hidden="true" /><span><strong>{reviewerCount}</strong> Featured Players</span></li>
                            <li><i className="fa-solid fa-star" aria-hidden="true" /><span><strong>{average.toFixed(1)}/5</strong> Featured Rating</span></li>
                            <li><Link href="/lottery"><i className="fa-solid fa-ticket" aria-hidden="true" /><span><strong>Lottery</strong> Browse Draws</span></Link></li>
                            <li><Link href="/contact-us"><i className="fa-solid fa-headset" aria-hidden="true" /><span><strong>Support</strong> Contact Us</span></Link></li>
                        </ul>
                    </div>
                    <div className={styles.reviews} id="home-testimonial-reviews">
                        {reviews.map((review) => (
                            <figure key={review.id} className={`${styles.review} ${boardStyles.animatedRimCard}`}>
                                <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                                <div className={styles.stars} role="img" aria-label={`${review.stars} out of 5 stars`}>
                                    {Array.from({ length: review.stars }, (_, index) => <span key={index} aria-hidden="true">★</span>)}
                                </div>
                                <blockquote>{review.quote}</blockquote>
                                <figcaption>
                                    <Image src={review.image} width={64} height={64} alt="" />
                                    <span><strong>{review.authorName}</strong><small>{review.authorRole}</small></span>
                                </figcaption>
                            </figure>
                        ))}
                    </div>
                    {pageCount > 1 && (
                        <nav className={styles.controls} aria-label="Testimonial pages">
                            <button type="button" aria-label="Previous reviews" aria-controls="home-testimonial-reviews" onClick={() => setPage((page + pageCount - 1) % pageCount)}><i className="ti ti-chevron-left" aria-hidden="true" /></button>
                            <div>
                                {Array.from({ length: pageCount }, (_, index) => (
                                    <button key={index} type="button" aria-label={`Review page ${index + 1}`} aria-current={page === index ? "page" : undefined} aria-controls="home-testimonial-reviews" onClick={() => setPage(index)} />
                                ))}
                            </div>
                            <button type="button" aria-label="Next reviews" aria-controls="home-testimonial-reviews" onClick={() => setPage((page + 1) % pageCount)}><i className="ti ti-chevron-right" aria-hidden="true" /></button>
                            <span className="visually-hidden" aria-live="polite">Review page {page + 1} of {pageCount}</span>
                        </nav>
                    )}
                </div>
            </section>
            <section className={styles.referral} aria-labelledby="home-referral-title">
                <div className="container">
                    <div className={styles.referralLayout}>
                        <div>
                            <span className={styles.badge}><i className="fa-solid fa-user-plus" aria-hidden="true" /> Refer &amp; Earn</span>
                            <h2 id="home-referral-title">Invite Friends &amp; <span>Earn <em>Rewards</em></span></h2>
                            <p>Invite your friends to join and play on Zio Lottery, and track your eligible rewards in your account.</p>
                            <ul className={styles.perks}>
                                <li><i className="fa-solid fa-users" aria-hidden="true" /><strong>Invite More Friends</strong><small>Share your personal referral link with friends.</small></li>
                                <li><i className="fa-solid fa-bolt" aria-hidden="true" /><strong>Earn Referral Rewards</strong><small>Earn rewards when your referrals qualify.</small></li>
                                <li><i className="fa-solid fa-gift" aria-hidden="true" /><strong>Track Your Rewards</strong><small>See eligible rewards in your dashboard.</small></li>
                            </ul>
                            <div className={styles.actions}>
                                <Link href={inviteUrl}><i className="fa-solid fa-users" aria-hidden="true" /> Invite &amp; Earn Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                                <Link href="#home-referral-steps"><i className="fa-solid fa-circle-play" aria-hidden="true" /> How It Works</Link>
                            </div>
                        </div>
                        <div className={styles.artworkScene} aria-hidden="true">
                            <span className={`${styles.artworkPiece} ${styles.referralOrbit}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralPlatform}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralHover}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralCharacter}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralInvite}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralTicket}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralGift}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralCoinOne}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralCoinTwo}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralCoinThree}`} />
                            <span className={`${styles.artworkPiece} ${styles.referralCoinFour}`} />
                        </div>
                    </div>
                    <div className={`${styles.steps} ${boardStyles.animatedRimCard}`} id="home-referral-steps">
                        <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                        <h3><i className="fa-solid fa-gear" aria-hidden="true" /> How It Works?</h3>
                        <ol>
                            {referralSteps.map(([icon, title, description], index) => (
                                <li key={title}>
                                    <i className={`fa-solid ${icon}`} aria-hidden="true" />
                                    <b className={styles.stepNumber} aria-hidden="true">{index + 1}</b>
                                    <span><strong>{title}</strong><small>{description}</small></span>
                                </li>
                            ))}
                        </ol>
                    </div>
                </div>
            </section>
        </div>
    );
}
