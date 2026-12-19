"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import StoryData from "@/public/data/story-data";
import artwork from "@/public/images/banner/home-referral-artwork.webp";
import { useAuth } from "@/hooks/useAuth";
import { Laurels } from "./lottery/WinnerShield";
import styles from "./HomeCommunity.module.css";

const pageSize = 6;
const pageCount = Math.ceil(StoryData.length / pageSize);
const reviewerCount = new Set(StoryData.map((review) => review.authorName)).size;
const average = StoryData.reduce((sum, review) => sum + review.stars, 0) / StoryData.length;
const referralSteps = [
    ["ti-link", "Invite Friends", "Share your referral link."],
    ["ti-users", "They Join & Play", "Friends register and play."],
    ["ti-gift", "Get Rewarded", "Track eligible rewards in your dashboard."],
];

export default function HomeCommunity() {
    const [page, setPage] = useState(0);
    const { isLoggedIn } = useAuth();
    const affiliatePath = "/dashboard/affiliate/";
    const inviteUrl = isLoggedIn ? affiliatePath : `/sign-in?redirect=${encodeURIComponent(affiliatePath)}`;
    const reviews = StoryData.slice(page * pageSize, (page + 1) * pageSize);

    return (
        <div className={styles.community}>
            <section className={styles.testimonials} aria-labelledby="home-testimonials-title">
                <div className="container">
                    <header className={styles.header}>
                        <span className={styles.badge}><i className="ti ti-message-circle" aria-hidden="true" /> Player Testimonials</span>
                        <div className={styles.heading}>
                            <Laurels />
                            <h2 id="home-testimonials-title">What Our <em>Players</em> Say</h2>
                            <Laurels right />
                        </div>
                        <p>Read about the experiences featured by the Zio Lottery community.</p>
                    </header>
                    <ul className={styles.stats} aria-label="Testimonial highlights">
                        <li><i className="ti ti-users" aria-hidden="true" /><span><strong>{reviewerCount}</strong> Featured Players</span></li>
                        <li><i className="ti ti-star" aria-hidden="true" /><span><strong>{average.toFixed(1)}/5</strong> Featured Rating</span></li>
                        <li><Link href="/lottery"><i className="ti ti-ticket" aria-hidden="true" /><span><strong>Lottery</strong> Browse Draws</span></Link></li>
                        <li><Link href="/contact-us"><i className="ti ti-headset" aria-hidden="true" /><span><strong>Support</strong> Contact Us</span></Link></li>
                    </ul>
                    <div className={styles.reviews} id="home-testimonial-reviews">
                        {reviews.map((review) => (
                            <figure key={review.id} className={styles.review}>
                                <div className={styles.stars} role="img" aria-label={`${review.stars} out of 5 stars`}>
                                    {Array.from({ length: review.stars }, (_, index) => <span key={index} aria-hidden="true">★</span>)}
                                </div>
                                <blockquote>{review.quote}</blockquote>
                                <figcaption>
                                    <Image src={review.image} width={46} height={46} alt="" />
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
                            <span className={styles.badge}><i className="ti ti-user-plus" aria-hidden="true" /> Refer &amp; Earn</span>
                            <h2 id="home-referral-title">Invite Friends &amp; <em>Earn Rewards</em></h2>
                            <p>Invite friends to join Zio Lottery and track eligible referral rewards in your account.</p>
                            <ul className={styles.perks}>
                                <li><i className="ti ti-share" aria-hidden="true" /><strong>Personal Referral Link</strong></li>
                                <li><i className="ti ti-user-plus" aria-hidden="true" /><strong>Invite More Friends</strong></li>
                                <li><i className="ti ti-gift" aria-hidden="true" /><strong>Track Your Rewards</strong></li>
                            </ul>
                            <div className={styles.actions}>
                                <Link href={inviteUrl}>Invite &amp; Earn Now <i className="ti ti-arrow-right" aria-hidden="true" /></Link>
                                <Link href="#home-referral-steps"><i className="ti ti-player-play" aria-hidden="true" /> How It Works</Link>
                            </div>
                        </div>
                        <Image className={styles.artwork} src={artwork} alt="" sizes="(max-width: 767px) 90vw, (max-width: 1399px) 48vw, 580px" />
                    </div>
                    <div className={styles.steps} id="home-referral-steps">
                        <h3>How It Works</h3>
                        <ol>
                            {referralSteps.map(([icon, title, description]) => (
                                <li key={title}>
                                    <i className={`ti ${icon}`} aria-hidden="true" />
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
