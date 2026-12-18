'use client'

import { useEffect, useState } from "react";
import styles from "./dashboard.module.css";
import { useAuth } from "@/hooks/useAuth";
import LatestDrawMobileCard from "./LatestDrawMobileCard";
import ReferEarnMobileCard from "./ReferEarnMobileCard";
import PopularLotteryMobileCard from "./PopularLotteryMobileCard";
import LotteryResultMobileCard from "./LotteryResultMobileCard";
import ActionBottomSheet from "./Actionbottomsheet";
import Link from "next/link";

type ModalType = "deposit" | "withdraw" | null;

const shortcuts = [
  { href: "/dashboard/lottery/", label: "Lotteries", icon: "fa-trophy", tone: "tileGreen" },
  { href: "/dashboard/investment/", label: "Investment", icon: "fa-chart-line", tone: "tileGold" },
  { href: "/dashboard/ticket-history/", label: "My Tickets", icon: "fa-ticket", tone: "tilePurple" },
  { href: "/dashboard/wallet/", label: "My Wallet", icon: "fa-wallet", tone: "tileRed" },
] as const;

export default function DashboardPage() {

  const [modalType, setModalType] = useState<ModalType>(null);

  const { user, isLoading } = useAuth();
  const savedAmount: unknown = user?.wallet?.amount;
  const [liveAmount, setLiveAmount] = useState<number | null>(null);

  useEffect(() => {
    const updateBalance = (event: Event) => {
      const amount = (event as CustomEvent<{ amount?: number }>).detail?.amount;
      if (typeof amount === "number" && Number.isFinite(amount)) setLiveAmount(amount);
    };
    window.addEventListener("walletBalanceChanged", updateBalance);
    return () => window.removeEventListener("walletBalanceChanged", updateBalance);
  }, []);

  useEffect(() => { setLiveAmount(null); }, [savedAmount]);

  const amount = liveAmount ?? (savedAmount == null ? NaN : Number(savedAmount));
  const balance = Number.isFinite(amount)
    ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount)
    : "—";

  return (
    <div className={`d-md-none ${styles.screen}`}>
      <div className="container-flouid">
        <div className="row h-100 justify-content-center align-items-start">
          <div className={`col-12 px-0 ${styles.wrap}`}>

            <section className={styles.balanceCard} aria-label="Wallet summary">
              <div className={styles.balanceCardInner}>
                <div className={styles.walletHeading}>
                  <span className={styles.walletEmblem}><i className="fa-solid fa-wallet" aria-hidden="true" /></span>
                  <span className={styles.label}>Available wallet balance</span>
                </div>
                <div className={styles.balanceValue} aria-live="polite">{isLoading ? "Loading…" : balance}</div>
                <div className={styles.balanceActions}>
                  <button type="button" className={styles.depositBtn} onClick={() => setModalType("deposit")}>
                    <i className="fa-solid fa-arrow-down" aria-hidden="true" /> Deposit
                  </button>
                  <button type="button" className={styles.depositBtn} onClick={() => setModalType("withdraw")}>
                    <i className="fa-solid fa-arrow-up" aria-hidden="true" /> Withdraw
                  </button>
                </div>
              </div>
            </section>

            <nav className={styles.walletShortcuts} aria-label="Dashboard shortcuts">
              {shortcuts.map(({ href, label, icon, tone }) => (
                <Link key={href} href={href}>
                  <span className={`${styles.navTile} ${styles[tone]}`}>
                    <i className={`fa-solid ${icon}`} aria-hidden="true" />
                  </span>
                  <span className={styles.navLabel}>{label}</span>
                </Link>
              ))}
            </nav>

          </div>
        </div>

        <div className={styles.mobileSection}>
          <LatestDrawMobileCard />
        </div>

        <div className={styles.mobileSection}>
          <ReferEarnMobileCard bgImageUrl="/images/refer_bg_image.svg" />
        </div>

        <div className={styles.mobileSection}>
          <PopularLotteryMobileCard />
        </div>

        <div className={styles.mobileSection}>
          <LotteryResultMobileCard />
        </div>

      </div>

       <ActionBottomSheet
        type={modalType}
        onClose={() => setModalType(null)}
      />

    </div>
  );
}
