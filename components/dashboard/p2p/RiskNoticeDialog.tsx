"use client";

import { useId, type RefObject } from "react";

const PAYMENT_PROOF_NOTICE = "Keep all proof of payment in this chat.";
const PAYMENT_PROOF_FORMATS = "Images only (JPEG, PNG, WebP, GIF).";
export const RISK_WARNING = {
  label: "Warning",
  icon: "fa-triangle-exclamation",
  text: "Fake documents, false payment proofs, misleading information, third-party payments, fraud, scam attempts, and system abuse are strictly prohibited. Confirmed violations will result in account suspension.",
  warning: true,
};
const RISK_NOTICE = {
  title: "Risk Notice",
  subtitle: "Please read the following rules carefully before proceeding.",
  acknowledge: "I Understand",
  sections: [
    RISK_WARNING,
    {
      label: "Buy",
      icon: "fa-cart-shopping",
      warning: false,
      text: "Do not pay more than the specified order amount. Never cancel an order after payment. If you do not receive USD, submit an appeal or contact support immediately.",
    },
    {
      label: "Sell",
      icon: "fa-coins",
      warning: false,
      text: "Never release USD without verifying full payment. Do not confirm payment based solely on SMS or screenshots. If any issues arise, submit an appeal or contact support immediately.",
    },
  ],
};

type Props = {
  noticeDialog: RefObject<HTMLDialogElement | null>;
  showChatReminder?: boolean;
};

export default function RiskNoticeDialog({ noticeDialog, showChatReminder = false }: Props) {
  const noticeDialogTitle = useId();
  const noticeDialogDescription = useId();

  return (
    <dialog
      ref={noticeDialog}
      className="p2pNoticeDialog"
      aria-labelledby={noticeDialogTitle}
      aria-describedby={noticeDialogDescription}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <header className="p2pNoticeDialogHeader">
        <i className="fa-solid fa-shield-halved p2pNoticeDialogIcon" aria-hidden="true" />
        <div>
          <h2 id={noticeDialogTitle}>{RISK_NOTICE.title}</h2>
          <p id={noticeDialogDescription}>{RISK_NOTICE.subtitle}</p>
        </div>
        <button
          className="p2pNoticeClose"
          type="button"
          aria-label="Close risk notice"
          onClick={() => noticeDialog.current?.close()}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true" />
        </button>
      </header>
      <div className="p2pNoticeDialogContent">
        {RISK_NOTICE.sections.map(section => (
          <section key={section.label} className={`p2pNoticeRule${section.warning ? " p2pNoticeRuleWarning" : ""}`}>
            <span className="p2pNoticeRuleIcon"><i className={`fa-solid ${section.icon}`} aria-hidden="true" /></span>
            <div className="p2pNoticeRuleCopy">
              <h3>{section.warning ? <span>{section.label}</span> : <>{section.label} — <span>{RISK_NOTICE.title}</span></>}</h3>
              <p>{section.text}</p>
            </div>
          </section>
        ))}
        {showChatReminder && <p className="p2pNoticeProofReminder">{PAYMENT_PROOF_NOTICE} {PAYMENT_PROOF_FORMATS}</p>}
        <button className="p2pNoticeAcknowledge" type="button" onClick={() => noticeDialog.current?.close()}>
          <i className="fa-solid fa-circle-check" aria-hidden="true" />
          <span>{RISK_NOTICE.acknowledge}</span>
        </button>
      </div>
    </dialog>
  );
}
