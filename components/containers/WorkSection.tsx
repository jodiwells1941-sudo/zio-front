import Image from "next/image";
import styles from "./WorkSection.module.css";

const steps = [
    { title: "Explore the Demo", description: "Choose a sample game." },
    { title: "Try a Sample Ticket", description: "Select numbers for free." },
    { title: "View Demo Results", description: "See a simulated result. No prizes." },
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
                                        <div className={styles.ticketBadge}>
                                            <Image src="/images/step-1-badge.png" alt="" fill sizes="80px" />
                                        </div>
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
                                        <span className={styles.artworkBase} />
                                        <span className={styles.artworkObject} />
                                        <span>{index + 1}</span>
                                    </>
                                )}
                            </div>
                            <h3>{title}</h3>
                            <p>{description}</p>
                        </li>
                    ))}
                </ol>
                <div className={styles.footer}>
                    <span>Free interactive demo</span>
                    <span>No payments, cash value, or prizes.</span>
                </div>
            </div>
        </section>
    );
}
