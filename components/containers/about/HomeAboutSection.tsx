import Image from "next/image";
import Link from "next/link";
import styles from "./HomeAboutSection.module.css";

const benefits = [
    {
        icon: "ti-scale",
        title: "Fair & Transparent",
        description: "Committed to fair and transparent lottery draws.",
    },
    {
        icon: "ti-shield-check",
        title: "Instant Secure Payouts",
        description: "Enjoy quick, secure payouts with peace of mind.",
    },
];

const checklist = [
    { icon: "ti-eye", label: "Clear Draw Information" },
    { icon: "ti-list-check", label: "Easy-to-Read Results" },
    { icon: "ti-shield-check", label: "Account Security" },
    { icon: "ti-headset", label: "Helpful Support" },
];

const artworkPieces = [
    ["halo", styles.halo],
    ["platform", styles.platform],
    ["red-ticket-premium", styles.rearTicket],
    ["purple-ticket-premium", styles.frontTicket],
    ["ball-8", styles.purpleBall],
    ["ball-3", styles.goldBall],
    ["ball-5", styles.redBall],
    ["glass-lottery-coins", styles.drumCoins],
] as const;

export default function HomeAboutSection() {
    return (
        <section className={styles.section} aria-labelledby="home-top-rated-title">
            <div className={`container ${styles.layout}`}>
                <div className={styles.copy}>
                    <p className={styles.badge} data-home-reveal>
                        <Image src="/images/discover-secure-icon.svg" alt="" width={23} height={23} />
                        <strong>Trusted,</strong> by Thousands of Winners
                    </p>
                    <h2 className={styles.title} id="home-top-rated-title" data-home-reveal="0.08">
                        Join the Top-rated Lottery, <em>Play Here</em>
                    </h2>
                    <p className={styles.intro} data-home-reveal="0.16">
                        We go beyond simply offering lottery games. We provide a trusted, secure
                        environment where millions of players come to enjoy.
                    </p>
                    <ul className={styles.benefits}>
                        {benefits.map(({ icon, title, description }, index) => (
                            <li key={title} data-home-reveal={0.24 + index * 0.08}>
                                <span className={styles.icon}>
                                    {title === "Fair & Transparent" ? (
                                        <Image src="/images/fair-transparent-balance.svg" alt="" width={42} height={42} />
                                    ) : title === "Instant Secure Payouts" ? (
                                        <Image src="/images/discover-secure-icon.svg" alt="" width={38} height={38} />
                                    ) : (
                                        <i className={`ti ${icon}`} aria-hidden="true" />
                                    )}
                                </span>
                                <div>
                                    <h3>{title}</h3>
                                    <p>{description}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <ul className={styles.checklist}>
                        {checklist.map(({ icon, label }, index) => (
                            <li key={label} data-home-reveal={0.36 + index * 0.04}>
                                <span className={styles.checklistIcon} aria-hidden="true">
                                    {label === "Account Security" ? (
                                        <span className={styles.gradientShield} />
                                    ) : (
                                        <i className={`ti ${icon}`} />
                                    )}
                                </span>
                                <span>{label}</span>
                            </li>
                        ))}
                    </ul>
                    <div className={styles.actions} data-home-reveal="0.52">
                        <Link href="/lottery" className={styles.primary}>
                            Play Lottery <i className="ti ti-arrow-right" aria-hidden="true" />
                        </Link>
                        <Link href="#how-it-works" className={styles.secondary}>
                            <i className="ti ti-player-play" aria-hidden="true" /> How It Works
                        </Link>
                    </div>
                </div>
                <div className={styles.artworkScene} data-home-float aria-hidden="true">
                    <div className={styles.glassDrum}>
                        <div className={styles.machine}>
                            <svg viewBox="0 0 499 670" className={styles.machineDrawing} aria-hidden="true">
                                <defs>
                                    <radialGradient id="drum-glass" cx="48%" cy="42%" r="60%">
                                        <stop stopColor="#100621" stopOpacity=".96" />
                                        <stop offset=".8" stopColor="#35104e" stopOpacity=".8" />
                                        <stop offset="1" stopColor="#ff9552" stopOpacity=".5" />
                                    </radialGradient>
                                    <radialGradient id="drum-shine" cx="35%" cy="20%" r="82%">
                                        <stop stopColor="white" stopOpacity=".95" />
                                        <stop offset=".23" stopColor="white" stopOpacity=".12" />
                                        <stop offset=".46" stopOpacity="0" />
                                        <stop offset="1" stopColor="#19052d" stopOpacity=".78" />
                                    </radialGradient>
                                    <clipPath id="drum-interior">
                                        <circle cx="250" cy="234" r="218" />
                                    </clipPath>
                                </defs>
                                <circle cx="250" cy="234" r="220" fill="url(#drum-glass)" />
                                <g clipPath="url(#drum-interior)">
                                    {[
                                        { number: 7, x: 203, y: 262, color: "#ffc000" },
                                        { number: 4, x: 365, y: 367, color: "#983ce8" },
                                        { number: 6, x: 166, y: 359, color: "#69c51a" },
                                        { number: 3, x: 283, y: 252, color: "#ff0062" },
                                        { number: 18, x: 204, y: 292, color: "#ff3916" },
                                        { number: 8, x: 363, y: 283, color: "#244aff" },
                                        { number: 9, x: 282, y: 362, color: "#ffb300" },
                                    ].map(({ number, x, y, color }) => (
                                        <g key={number} className={styles.drumBall}>
                                            <circle cx={x} cy={y} r="54" fill={color} />
                                            <circle cx={x} cy={y} r="29" fill="#fff7ef" />
                                            <text x={x} y={y + 13} textAnchor="middle" fontSize="38" fontWeight="900" fill="#180828">{number}</text>
                                            <circle cx={x} cy={y} r="54" fill="url(#drum-shine)" />
                                        </g>
                                    ))}
                                </g>
                                <image href="/images/banner/top-rated-pieces/glass-lottery-machine-empty.webp" width="499" height="670" />
                            </svg>
                        </div>
                    </div>
                    {artworkPieces.map(([name, position]) => (
                        <span key={position} className={`${styles.artworkPiece} ${position}`}>
                            <Image
                                src={`/images/banner/top-rated-pieces/${name}.webp`}
                                alt=""
                                fill
                                sizes={name === "halo" || name === "platform" ? "(max-width: 767px) 90vw, 540px" : "(max-width: 767px) 55vw, 360px"}
                            />
                        </span>
                    ))}
                </div>
            </div>
        </section>
    );
}
