import Image from "next/image";
import styles from "./WorkSection.module.css";
import boardStyles from "./lottery/LotteryBoard.module.css";

const steps = [
    { title: "Choose Lottery", description: "Pick your preferred lottery." },
    { title: "Buy Tickets", description: "Select numbers & purchase." },
    { title: "Win & Get Paid", description: "Check results & receive payout." },
];

export default function WorkSection() {
    return (
        <section id="how-it-works" className={styles.section} aria-labelledby="how-it-works-title">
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
                <ol className={styles.steps}>
                    {steps.map(({ title, description }, index) => (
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
                    ))}
                </ol>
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
