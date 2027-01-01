import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import styles from "@/components/containers/HomeClosing.module.css";

type SiteFooterProps = {
  homeHref?: string;
  recentGames?: [string, string][];
  showMobileContact?: boolean;
};

const groups = [
  ["Quick Links", [["Home", "/"], ["Play Now", "/lottery"], ["Results", "/lottery-result"], ["Winners", "/lottery-winner"], ["Promotions", "/promotions"]]],
  ["Lottery", [["Explore All Lotteries", "/lottery"]]],
  ["Support", [["Help Center", "/dashboard/support"], ["Contact Us", "/contact-us"], ["Terms & Conditions", "/terms-conditions"], ["Privacy Policy", "/privacy-policy"]]],
] as const;

const publicSite = encodeURIComponent("https://ziolottery.com/");
const shareLinks = [
  ["fa-brands fa-facebook-f", "Share on Facebook", `https://www.facebook.com/sharer/sharer.php?u=${publicSite}`],
  ["fa-brands fa-x-twitter", "Share on X", `https://x.com/intent/tweet?url=${publicSite}`],
  ["fa-brands fa-telegram", "Share on Telegram", `https://t.me/share/url?url=${publicSite}`],
  ["fa-brands fa-youtube", "YouTube", ""],
  ["fa-brands fa-instagram", "Instagram", ""],
] as const;

export default function SiteFooter({ homeHref = "/", recentGames = [], showMobileContact = false }: SiteFooterProps) {
  return <footer className={styles.footer}>
    <div className="container">
      <div className={styles.footerGrid}>
        <div className={styles.brand}>
          <Link href={homeHref} className={styles.wordmark}><Image src={logo} width={192} alt="Zio Lottery home" /></Link>
          <p>Explore lotteries, upcoming draws, and published results on a seamless, user-friendly platform.</p>
          <ul className={styles.socials} aria-label="Zio Lottery social links">
            {shareLinks.map(([icon, label, href]) => <li key={label}>{href ? <Link href={href} aria-label={label}><i className={icon} aria-hidden="true" /></Link> : <span role="img" aria-label={label}><i className={icon} aria-hidden="true" /></span>}</li>)}
          </ul>
        </div>
        {groups.map(([label, links]) => <nav key={label} aria-label={label}>
          <h2>{label}</h2>
          <ul>{(label === "Lottery" && recentGames.length ? recentGames : links).map(([text, href]) => <li key={text}>{href ? <Link href={href === "/" ? homeHref : href} className={styles.footerNavLink}><i className="fa-solid fa-arrow-right" aria-hidden="true" />{text}</Link> : text}</li>)}</ul>
        </nav>)}
        <div className={`${styles.contact} ${showMobileContact ? styles.showMobileContact : ""}`}>
          <h2>Get In Touch</h2>
          <ul>
            <li><span><i className="fa-solid fa-phone" aria-hidden="true" /> 01234 567 890</span></li>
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
        </nav>
      </div>
      <p className={styles.copyright}>© {new Date().getFullYear()} Zio Lottery. All Rights Reserved.</p>
    </div>
  </footer>;
}
