import Image from "next/image";
import Link from "next/link";
import logo from "@/public/images/logo.png";
import styles from "@/app/contact-us/contactPage.module.css";

const linkGroups = [
  { title: "Quick Links", links: [["Home", "/"], ["About Us", "/about-us"], ["Games", "/lottery"], ["Lottery", "/lottery"], ["Blog", "/about-us"]] },
  { title: "Categories", links: [["Jackpot", "/lottery"], ["Slots", "/lottery"], ["Casino", "/lottery"], ["Gambling", "/lottery"], ["Lottery", "/lottery"]] },
  { title: "Help & Support", links: [["FAQs", "/contact-us"], ["Contact Us", "/contact-us"], ["Create Account", "/sign-up"], ["Sign In", "/sign-in"], ["Report Issue", "/contact-us"]] },
] as const;

export default function ContactFooter() {
  return <footer className={styles.footer}>
    <div className={styles.footerInner}>
      <div className={styles.footerBrand}><Link href="/"><Image src={logo} alt="Zio Lottery" width={150} /></Link><p>Zio Lottery is an innovative online lottery platform designed for players who want a secure, fair and exciting way to participate in lottery draws.</p><div className={styles.social}><Link href="https://facebook.com" aria-label="Facebook">f</Link><Link href="https://instagram.com" aria-label="Instagram">◎</Link><Link href="https://x.com" aria-label="X">𝕏</Link><Link href="https://t.me" aria-label="Telegram">➤</Link></div></div>
      {linkGroups.map(group => <div className={styles.footerLinks} key={group.title}><h2>{group.title}</h2><ul>{group.links.map(([label, href]) => <li key={label}><Link href={href}>{label}</Link></li>)}</ul></div>)}
      <div className={styles.footerContact}><h2>Get In Touch</h2><p><i className="ti ti-phone-call" aria-hidden="true" /><span><Link href="tel:+15865678954">+1 (586) 567 89 54</Link><br /><Link href="tel:+14845847934">+1 (484) 584 79 34</Link></span></p><p><i className="ti ti-mail" aria-hidden="true" /><span><Link href="mailto:support@ziolottery.com">support@ziolottery.com</Link><br /><Link href="mailto:contact@ziolottery.com">contact@ziolottery.com</Link></span></p><p><i className="ti ti-map-pin" aria-hidden="true" /><span>2912 Westheimer Rd,<br /> Santa Ana, Illinois 85486</span></p></div>
    </div>
    <div className={styles.footerBottom}><span>Copyright © {new Date().getFullYear()} <Link href="/">Zio Lottery</Link>. All Rights Reserved.</span><nav><Link href="/contact-us">Help &amp; Support</Link><Link href="/terms-conditions">Terms &amp; Conditions</Link><Link href="/privacy-policy">Privacy Policy</Link></nav></div>
  </footer>;
}
