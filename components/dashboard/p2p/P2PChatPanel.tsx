"use client";

import { useTradeChat } from "@/hooks/useTradeChat";
import { useSearchParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import RiskNoticeDialog, { RISK_WARNING } from "./RiskNoticeDialog";

type P2PChatPanelProps = {
  isLocalTrade?: boolean;
  readOnlyWhilePending?: boolean;
};

export default function P2PChatPanel({ isLocalTrade = false, readOnlyWhilePending = false }: P2PChatPanelProps) {
  const searchParams = useSearchParams();
  const tradeIdParam = searchParams.get("trade_id");

  const tradeId = useMemo(() => {
    if (!tradeIdParam) return null;
    const n = Number(tradeIdParam);
    return Number.isFinite(n) && n > 0 ? n : null;
  }, [tradeIdParam]);

  const {
    counterpartyName,
    chatClosed,
    trade,
    messages,
    loading,
    sending,
    input,
    setInput,
    pendingImage,
    setPendingImage,
    noticeOpen,
    setNoticeOpen,
    send,
    fileRef,
    bodyRef,
    formatMsgTime,
  } = useTradeChat(tradeId);

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const noticeDialog = useRef<HTMLDialogElement>(null);

  const initials = counterpartyName.slice(0, 2).toUpperCase();
  const canSubmitPaymentProof = isLocalTrade && trade?.status === 2 && trade.status_list?.includes(5);
  const canConfirmPaymentReceived = isLocalTrade && trade?.status === 5 && trade.status_list?.includes(6);

  if (!tradeId) {
    return (
      <div className="p2pChatWrap">
        <div className="p2pChatCard">
          <p className="text-muted small p-3 mb-0">Select a trade to use chat.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p2pChatWrap">
      <div className="p2pChatCard">
        <div className="p2pChatHeader">
          <div className="p2pChatAvatar">
            <span>{initials}</span>
          </div>
          <div className="p2pChatHeadText">
            <div className="p2pChatNameRow">
              <span className="p2pChatName">{counterpartyName}</span>
            </div>
            <div className="p2pChatSub">
              <span className="dotOnline" /> Encrypted channel
            </div>
          </div>
          <div className="p2pChatHeaderAside">
            <span className="p2pChatMeta">{isLocalTrade ? "Local Order Chat" : "P2P Order Chat"}</span>
            {(canSubmitPaymentProof || canConfirmPaymentReceived) && (
              <div className="p2pChatHeaderActions">
                {canSubmitPaymentProof && (
                  <button type="button" className="p2pChatAction" onClick={() => window.dispatchEvent(new Event("local-trade-open-payment-proof"))}>
                    <i className="fa-solid fa-receipt" aria-hidden="true" /> Payment Proof
                  </button>
                )}
                {canConfirmPaymentReceived && (
                  <button type="button" className="p2pChatAction" onClick={() => window.dispatchEvent(new Event("local-trade-confirm-payment-received"))}>
                    Release Order
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {noticeOpen && (
          <div className="p2pChatNotice py-1">
            <i className={`fa-solid ${RISK_WARNING.icon} p2pNoticeIcon`} aria-hidden="true" />
            <span className="p2pNoticePreview fs-10">{RISK_WARNING.label}: {RISK_WARNING.text}</span>
            <button
              className="p2pNoticeMore"
              type="button"
              aria-haspopup="dialog"
              onClick={() => noticeDialog.current?.showModal()}
            >
              See more
            </button>
            <button
              className="p2pNoticeClose"
              type="button"
              aria-label="Dismiss notice"
              onClick={() => setNoticeOpen(false)}
            >
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
        )}

        <RiskNoticeDialog noticeDialog={noticeDialog} showChatReminder />

        <div className="p2pChatBody" ref={bodyRef}>
          {loading ? (
            <div className="p2pChatDay text-center">Loading…</div>
          ) : (
            <>
              {messages.map((m) => (
                <div key={m.id} className={`p2pMsg ${m.is_sender ? "self" : "other"}`}>
                  <div className="p2pMsgBubble">
                    {m.attachment && (
                      <button
                        type="button"
                        className="p-0 border-0 bg-transparent w-100 text-start"
                        onClick={() => setSelectedImage(m.attachment ?? null)}
                        aria-label="Open image attachment"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.attachment} alt="attachment" className="p2pChatImg" />
                      </button>
                    )}
                    {m.message ? <div className="mt-1">{m.message}</div> : null}
                  </div>
                  <div className="p2pMsgTime">
                    {m.sender?.name ?? "User"} · {formatMsgTime(m.send_at || m.created_at)}
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        {selectedImage && (
          <div
            className="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center "
            style={{ background: "rgba(0,0,0,0.75)", zIndex: 1040 }}
            onClick={() => setSelectedImage(null)}
          >
            <div className="position-relative z_index" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="btn btn-sm btn-dark position-absolute top-0 end-0 m-2 rounded-circle"
                aria-label="Close image preview"
                onClick={() => setSelectedImage(null)}
              >
                <i className="fa-solid fa-xmark" />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={selectedImage}
                alt="Open chat attachment"
                style={{ maxWidth: "min(92vw, 900px)", maxHeight: "80vh", objectFit: "contain", borderRadius: 12 }}
              />
            </div>
          </div>
        )}

        {chatClosed || (readOnlyWhilePending && (!trade || trade.status === 1)) ? (
          <div className="order-chat-closed" role="status">
            <i className="fa-solid fa-lock" aria-hidden="true" />
            {chatClosed ? "Chat is closed for this order." : "You can reply after the order is accepted."}
          </div>
        ) : (
          <>
            {pendingImage && (
              <div className="px-3 py-2 small text-white-50 border-top border-secondary border-opacity-25">
                Attached: {pendingImage.name}{" "}
                <button
                  type="button"
                  className="btn btn-link btn-sm text-danger p-0 ms-2"
                  onClick={() => {
                    setPendingImage(null);
                    if (fileRef.current) fileRef.current.value = "";
                  }}
                >
                  Remove
                </button>
              </div>
            )}

            <div className="p2pChatInputRow">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                className="d-none"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  setPendingImage(f ?? null);
                }}
              />
              <button
                className="p2pPlusBtn"
                type="button"
                aria-label="attach image"
                onClick={() => fileRef.current?.click()}
                disabled={sending}
              >
                <i className="fa-solid fa-plus" />
              </button>
              <input
                className="p2pChatInput"
                placeholder="Enter message here"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                disabled={sending}
              />
              <button
                className="p2pSendBtn"
                type="button"
                aria-label="send"
                disabled={sending || (!input.trim() && !pendingImage)}
                onClick={() => void send()}
              >
                <i className="fa-solid fa-paper-plane" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
