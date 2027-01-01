'use client';

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useHomeAutoplay } from "@/hooks/useHomeAutoplay";
import styles from "./WorkSection.module.css";
import boardStyles from "./lottery/LotteryBoard.module.css";

const steps = [
    { title: "Choose Lottery", description: "Pick your preferred lottery." },
    { title: "Buy Tickets", description: "Select numbers & purchase." },
    { title: "Win & Get Paid", description: "Check results & receive payout." },
];

export default function WorkSection() {
    const sectionRef = useRef<HTMLElement>(null);
    const [isMobile, setIsMobile] = useState(false);
    const [activeStep, setActiveStep] = useState(0);
    const touchStartX = useRef<number | null>(null);

    useEffect(() => {
        const media = window.matchMedia("(max-width: 575px)");
        const update = () => setIsMobile(media.matches);
        update();
        media.addEventListener("change", update);
        return () => media.removeEventListener("change", update);
    }, []);

    const visibleSteps = isMobile ? steps.slice(activeStep, activeStep + 1) : steps;
    useHomeAutoplay(sectionRef, () => setActiveStep((index) => (index + 1) % steps.length), isMobile && steps.length > 1, 30000);

    return (
        <section ref={sectionRef} id="how-it-works" className={styles.section} aria-labelledby="how-it-works-title">
            <div className={`container ${styles.content}`}>
                <header className={styles.header}>
                    <span className={styles.badge}>
                        <i className="fa-solid fa-layer-group" aria-hidden="true" /> Step by Step Process
                    </span>
                    <div className={styles.heading}>
                        <h2 id="how-it-works-title">How It <em>Works</em></h2>
                    </div>
                    <p>Explore the free demo in 3 simple steps. No purchases or prizes.</p>
                </header>
                <div className={isMobile ? styles.mobileStepFrame : undefined}>
                <ol
                    className={`${styles.steps} ${isMobile ? styles.mobileSteps : ""}`}
                    onTouchStart={isMobile ? (event) => { touchStartX.current = event.touches[0]?.clientX ?? null; } : undefined}
                    onTouchEnd={isMobile ? (event) => {
                        if (touchStartX.current === null) return;
                        const delta = event.changedTouches[0].clientX - touchStartX.current;
                        touchStartX.current = null;
                        if (Math.abs(delta) < 40) return;
                        setActiveStep((index) => (index + (delta < 0 ? 1 : steps.length - 1)) % steps.length);
                    } : undefined}
                >
                    {visibleSteps.map(({ title, description }) => {
                        const index = steps.findIndex((step) => step.title === title);
                        return (
                        <li key={title}>
                            <div className={styles.artwork} aria-hidden="true">
                                {index === 0 ? (
                                    <>
                                        <div className={styles.ticketPlatform}>
                                            <Image src="/images/step-1-platform-light-glow.png" alt="" fill sizes="296px" />
                                        </div>
                                        <div className={styles.ticketObject}>
                                            <Image src="/images/step-1-ticket.png" alt="" fill sizes="274px" />
                                        </div>
                                        <div className={styles.ticketBadge}>1</div>
                                    </>
                                ) : index === 1 ? (
                                    <>
                                        <div className={styles.ticketPlatform}>
                                            <Image src="/images/step-1-platform-light-glow.png" alt="" fill sizes="296px" />
                                        </div>
                                        <div className={styles.cartAssembly}>
                                            <div className={styles.cartTicketBack}>
                                                <Image src="/images/step-1-ticket.png" alt="" fill sizes="190px" />
                                            </div>
                                            <div className={styles.cartTicketFront}>
                                                <Image src="/images/step-1-ticket.png" alt="" fill sizes="170px" />
                                            </div>
                                            <div className={styles.cartObject}>
                                                <Image src="/images/step-2-separate-cart.png" alt="" fill sizes="356px" />
                                            </div>
                                        </div>
                                        <div className={styles.cartBadge}>2</div>
                                    </>
                                ) : (
                                    <>
                                        <div className={styles.ticketPlatform}>
                                            <Image src="/images/step-1-platform-light-glow.png" alt="" fill sizes="296px" />
                                        </div>
                                        <div className={styles.trophyLaurelLeft}>
                                            <Image src="/images/step-3-laurel-left.png" alt="" fill sizes="100px" />
                                        </div>
                                        <div className={styles.trophyLaurelRight}>
                                            <Image src="/images/step-3-laurel-right.png" alt="" fill sizes="100px" />
                                        </div>
                                        <div className={styles.trophyObject}>
                                            <Image src="/images/step-3-trophy.png" alt="" fill sizes="200px" />
                                        </div>
                                        <div className={styles.trophyBadge}>3</div>
                                    </>
                                )}
                            </div>
                            <h3 className={boardStyles.animatedRimCard}>
                                <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints}`} aria-hidden="true" />
                                {title}
                            </h3>
                            <p>{description}</p>
                        </li>
                        );
                    })}
                </ol>
                {isMobile && (
                    <nav className={`${styles.mobileStepControls} ${styles.mobileStepSideControls}`} aria-label="How it works steps">
                        <button type="button" aria-label="Previous step" onClick={() => setActiveStep((index) => (index + steps.length - 1) % steps.length)}>
                            <i className="ti ti-chevron-left" aria-hidden="true" />
                        </button>
                        <div>
                            {steps.map(({ title }, index) => (
                                <button key={title} type="button" aria-label={`Show step ${index + 1}: ${title}`} aria-current={activeStep === index ? "true" : undefined} onClick={() => setActiveStep(index)} />
                            ))}
                        </div>
                        <span aria-live="polite">{activeStep + 1} / {steps.length}</span>
                        <button type="button" aria-label="Next step" onClick={() => setActiveStep((index) => (index + 1) % steps.length)}>
                            <i className="ti ti-chevron-right" aria-hidden="true" />
                        </button>
                    </nav>
                )}
                </div>
                <div className={`${styles.footer} ${boardStyles.animatedRimCard}`}>
                    <span className={`${boardStyles.animatedRim} ${boardStyles.animatedRimPoints} ${styles.footerRim}`} aria-hidden="true" />
                    <span className={styles.footerLead}>
                        <Image src="/images/demo-wallet-icon-v2.svg" alt="" width={52} height={48} /><b className="fs-5"> Payment Methods</b>
                    </span>
                    <span className={styles.footerFeatures}>
                        <span><Image src="/images/demo-green-token.svg" alt="" width={48} height={48} /> <b>USDT</b></span>
                        <span><Image src="/images/demo-blue-token.svg" alt="" width={48} height={48} /> <b>USDC</b></span>
                        <span><Image src="/images/demo-orange-token.svg" alt="" width={48} height={48} /> <b>BTC</b></span>
                        <span><Image src="/images/demo-red-token.svg" alt="" width={48} height={48} /> <b>TRX</b></span>
                    </span>
                    <span className={styles.footerEnd}>
                        <Image src="/images/demo-yellow-shield.svg" alt="" width={40} height={45} /> <b>Play Responsibly</b>
                        <strong className={styles.footerFree}>18+</strong>
                    </span>
                </div>
            </div>
        </section>
    );
}
