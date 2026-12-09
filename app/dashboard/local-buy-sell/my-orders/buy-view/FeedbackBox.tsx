"use client";

import Swal from "sweetalert2";
import { generateTradeReview } from "@/app/api/trade";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "../FeedbackModal.module.css";

interface FeedbackBoxProps {
  tradeId: number;
  buyerId: number;
  clientId: number;
  from?: string;
  initialOpen?: boolean;
  redirectTo?: string;
  tone?: "buy" | "sell";
}

interface FormErrors {
  type?: string;
  comment?: string;
}

const TAGS = [
  { label: "Fast transaction", icon: "fa-bolt" },
  { label: "Polite and friendly", icon: "fa-face-smile" },
  { label: "Patient", icon: "fa-hourglass-half" },
  { label: "Good price", icon: "fa-tag" },
  { label: "Safe and trustworthy", icon: "fa-shield-halved" },
];

export default function FeedbackBox({ tradeId, buyerId, clientId, from, initialOpen = true, redirectTo, tone }: FeedbackBoxProps) {
  const [type, setType] = useState<"positive" | "negative" | "">("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isOpen, setIsOpen] = useState(initialOpen);
  const route = useRouter();

  useEffect(() => {
    if (initialOpen) setIsOpen(true);
  }, [initialOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleTagClick = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleTypeSelect = (val: "positive" | "negative") => {
    setType(val);
    setErrors((prev) => ({ ...prev, type: undefined }));
  };

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!type) {
      newErrors.type = "Please select Positive or Negative before submitting.";
    }
    if (comment.trim().length > 0 && comment.trim().length < 5) {
      newErrors.comment = "Comment must be at least 5 characters.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;

    setLoading(true);

    try {
      const payload = {
        type,
        tags: selectedTags,
        comment: comment.trim(),
        trade_id: tradeId,
        buyer_id: buyerId,
        client_id: clientId,
      };

      const res = await generateTradeReview(payload);
      setIsOpen(false);

      // await Swal.fire({
      //   title: "Review submitted successfully",
      //   text: res?.message ?? "Thank you for your feedback.",
      //   icon: "success",
      //   background: "#151a23",
      //   color: "#f8fafc",
      //   confirmButtonColor: "#f0a500",
      //   iconColor: "#f0a500",
      // });

      setType("");
      setSelectedTags([]);
      setComment("");
      setErrors({});

      if (redirectTo) {
        route.replace(redirectTo);
      } else if (from == 'local') {
        route.replace("/dashboard/local-buy-sell/");
      } else {
        route.replace("/dashboard/orders");
      }

    } catch (err: unknown) {
      const data = (err as { response?: { data?: unknown } })?.response?.data;

      if (data && typeof data === 'object' && 'errors' in data) {
        const serverErrors: FormErrors = {};
        const errs = (data as { errors?: Record<string, string | string[]> }).errors;
        if (errs && typeof errs === 'object') {
          Object.entries(errs).forEach(([key, msgs]) => {
            serverErrors[key as keyof FormErrors] = Array.isArray(msgs)
              ? (msgs as string[])[0]
              : String(msgs);
          });
        }
        setErrors(serverErrors);
        const msg = (data as { message?: unknown }).message;
        const text = typeof msg === 'string'
          ? msg
          : (msg !== undefined && msg !== null ? String(msg) : "Please fix the errors.");
        await Swal.fire({ title: "Validation Error", text, icon: "error", showCloseButton: true });
      } else {
        const msg = data && typeof data === 'object' && 'message' in data
          ? String((data as { message?: unknown }).message)
          : "Something went wrong. Try again.";
        Swal.fire({ title: "Error", text: msg, icon: "error", showCloseButton: true });
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        className={`${styles.reopenButton} ${tone === "sell" ? styles.reopenButtonSell : tone === "buy" ? styles.reopenButtonP2PBuy : ""}`}
        onClick={() => setIsOpen(true)}
      >
        <i className="fa-regular fa-comment-dots" aria-hidden="true" />
        Leave feedback
      </button>
    );
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={event => {
        if (event.target === event.currentTarget) setIsOpen(false);
      }}
    >
      <section className={`${styles.modal} ${tone === "sell" ? styles.modalSell : tone === "buy" ? styles.modalP2PBuy : ""}`} role="dialog" aria-modal="true" aria-labelledby="buy-feedback-title">
        <header className={styles.header}>
          <span className={styles.headerIcon} aria-hidden="true">
            <i className="fa-regular fa-comment-dots" />
          </span>
          <div className={styles.headerCopy}>
            <h2 id="buy-feedback-title">Feedback</h2>
            <p>Review your trading partner</p>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => setIsOpen(false)}
            aria-label="Close feedback modal"
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </header>
        <form
          className={styles.body}
          aria-busy={loading}
          onSubmit={event => {
            event.preventDefault();
            if (!loading) void handleSubmit();
          }}
        >
          <div className={styles.sectionLabel} id="buy-feedback-rating">Rating <span>Required</span></div>
          <div className={styles.ratingChoices} role="group" aria-labelledby="buy-feedback-rating">
            <button
              type="button"
              onClick={() => handleTypeSelect("positive")}
              className={`${styles.ratingButton} ${type === "positive" ? styles.ratingPositive : ""}`}
              aria-pressed={type === "positive"}
            >
              <span className={styles.positiveIcon} aria-hidden="true"><i className="fa-regular fa-thumbs-up" /></span>
              Positive
              {type === "positive" && <i className={`fa-solid fa-check ${styles.ratingCheck}`} aria-hidden="true" />}
            </button>

            <button
              type="button"
              onClick={() => handleTypeSelect("negative")}
              className={`${styles.ratingButton} ${type === "negative" ? styles.ratingNegative : ""}`}
              aria-pressed={type === "negative"}
            >
              <span className={styles.negativeIcon} aria-hidden="true"><i className="fa-regular fa-thumbs-down" /></span>
              Negative
              {type === "negative" && <i className={`fa-solid fa-check ${styles.ratingCheck}`} aria-hidden="true" />}
            </button>
          </div>

          {errors.type && (
            <small className={styles.fieldError} role="alert">{errors.type}</small>
          )}

          <div className={styles.sectionLabel} id="buy-feedback-tags">Feedback tags <span>Optional</span></div>
          <div className={styles.tagList} role="group" aria-labelledby="buy-feedback-tags">
            {TAGS.map(({ label, icon }) => (
              <button
                key={label}
                type="button"
                onClick={() => handleTagClick(label)}
                className={`${styles.tagButton} ${selectedTags.includes(label) ? styles.tagSelected : ""}`}
                aria-pressed={selectedTags.includes(label)}
              >
                <i className={`fa-solid ${selectedTags.includes(label) ? "fa-check" : icon}`} aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <div className={styles.commentSection}>
            <label className={styles.commentLabel} htmlFor="buy-feedback-comment">
              <i className="fa-solid fa-pen" aria-hidden="true" />
              Comment <span>Optional</span>
            </label>
            <textarea
              id="buy-feedback-comment"
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                setErrors((prev) => ({ ...prev, comment: undefined }));
              }}
              className={styles.commentField}
              placeholder="Tell us about your experience"
              aria-invalid={!!errors.comment}
              aria-describedby={errors.comment ? "buy-feedback-comment-error" : undefined}
              rows={2}
            />
            {errors.comment && (
              <small id="buy-feedback-comment-error" className={styles.fieldError} role="alert">{errors.comment}</small>
            )}
          </div>

          <div className={styles.submitRow}>
            <button
              type="submit"
              disabled={loading}
              className={styles.submitButton}
            >
              {loading ? (
                <>
                  <span
                    className="spinner-border spinner-border-sm"
                    role="status"
                    aria-hidden="true"
                  />
                  Submitting...
                </>
              ) : (
                <>
                  <i className="fa-regular fa-paper-plane" aria-hidden="true" />
                  Submit Feedback
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
