"use client";

import React, {
  FormEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import ReactSelect from "react-select";
import countryList from "react-select-country-list";
import { toast } from "react-toastify";
import { submitMerchantApplicationApi, getMerchantDepositAmountApi } from "@/app/api/merchant";
import { walletSettingsDataApi, profileVerificationApi } from "@/app/api/auth";
import { useRouter } from "next/navigation";
import { getUserInfo } from "@/utils/auth";

/* =========================================================
   STORAGE
========================================================= */

const STORAGE_KEY = "merchant_application";

type PersistedApplication = {
  step: number;
  data: ApplicationData;
  depositPaid: boolean;
  agreed: boolean;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="field-error" role="alert" aria-live="polite">
      <i className="fa-solid fa-circle-exclamation" style={{ marginRight: 5 }} />
      {message}
    </p>
  );
}

type Option = { label: string; value: string };

type Step = 1 | 2 | 3 | 4;

type FieldErrors = Record<string, string>;

type ApplicationData = {
  // Step 1
  fullName: string;
  email: string;
  country: string;
  address: string;
};

interface Wallet {
  amount?: number | string;
  real_amount?: number;
  bonus_amount?: number;
  pending_withdrawal?: number;
  // Add other wallet properties as needed
}

interface WalletSettings {
  wallet?: Wallet;
}

const TOTAL_STEPS = 4;
const DEFAULT_DEPOSIT_AMOUNT = 500;

const STEPS = [
  "Basic Information",
  "Document Verification",
  "Security Deposit",
  "Review & Submit",
];

const initialData: ApplicationData = {
  fullName: "",
  email: "",
  country: "Bangladesh",
  address: "",
};

type DocType = "passport" | "driving_license" | "national_id" | "other_document";
type Side = "front" | "back";

interface DocumentSideState {
  file: File | null;
}

interface DocumentState {
  front: DocumentSideState;
  back: DocumentSideState;
}

type DocumentsState = Record<DocType, DocumentState>;

const DOCUMENT_TYPES: { id: DocType; apiPrefix: string; title: string }[] = [
  { id: "passport", apiPrefix: "passport", title: "Passport" },
  { id: "driving_license", apiPrefix: "driving_license", title: "Driving Licence" },
  { id: "national_id", apiPrefix: "national_id", title: "National ID" },
  { id: "other_document", apiPrefix: "other_document", title: "Other Government Document" },
];

const emptyDocSide = (): DocumentSideState => ({
  file: null,
});

const emptyDocumentState = (): DocumentState => ({
  front: emptyDocSide(),
  back: emptyDocSide(),
});

const EMPTY_DOCUMENTS: DocumentsState = DOCUMENT_TYPES.reduce(
  (acc, { id }) => {
    acc[id] = emptyDocumentState();
    return acc;
  },
  {} as DocumentsState
);

/* =========================================================
   PER-STEP VALIDATION
   Each validator returns which fields failed (keyed by the
   same field name used in ApplicationData / Documents) so the
   UI can show inline errors as well as a toast + banner.
========================================================= */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateStepOne(data: ApplicationData): FieldErrors {
  const errors: FieldErrors = {};

  if (!data.fullName.trim()) errors.fullName = "Full name is required.";

  if (!data.email.trim()) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(data.email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!data.country.trim()) errors.country = "Country is required.";
  if (!data.address.trim()) errors.address = "Address is required.";

  return errors;
}

// A document type counts as "provided" once at least its front side has
// either a newly selected file or an existing one on the server. The back
// side is captured when relevant (e.g. driving licence, national id) but
// isn't required, since some documents (e.g. passport) are single-sided.
function validateStepDocuments(documents: DocumentsState): FieldErrors {
  const errors: FieldErrors = {};
  return errors;
}

function validateStepDeposit(depositPaid: boolean): FieldErrors {
  const errors: FieldErrors = {};

  if (!depositPaid) {
    errors.deposit = "Please complete the security deposit before continuing.";
  }

  return errors;
}

function validateStepReview(agreed: boolean): FieldErrors {
  const errors: FieldErrors = {};

  if (!agreed) {
    errors.agreed = "Please confirm that all information is accurate.";
  }

  return errors;
}

function validateStep(
  step: Step,
  data: ApplicationData,
  documents: DocumentsState,
  depositPaid: boolean,
  agreed: boolean
): FieldErrors {
  switch (step) {
    case 1:
      return validateStepOne(data);
    case 2:
      return validateStepDocuments(documents);
    case 3:
      return validateStepDeposit(depositPaid);
    case 4:
      return validateStepReview(agreed);
    default:
      return {};
  }
}

const GENERIC_STEP_MESSAGES: Record<Step, string> = {
  1: "Please complete all required basic information.",
  2: "Optional: upload verification documents if available.",
  3: "Please complete the security deposit before continuing.",
  4: "Please confirm that all information is accurate.",
};

export default function MerchantApplication() {
  const [step, setStep] = useState<Step>(1);

  const [data, setData] =
    useState<ApplicationData>(initialData);

  const [documents, setDocuments] =
    useState<DocumentsState>(EMPTY_DOCUMENTS);

  const [documentStatus, setDocumentStatus] = useState<DocumentStatus>("missing");
  const [savedDocumentTypes, setSavedDocumentTypes] = useState<DocType[]>([]);
  const [documentsLoading, setDocumentsLoading] =
    useState(true);

  // Which document type / side the shared hidden file input is currently
  // targeting — mirrors VerifyProfilePage's activeDoc / activeSide pattern.
  const [activeDocType, setActiveDocType] =
    useState<DocType>("passport");

  const [activeSide, setActiveSide] =
    useState<Side>("front");

  const docInputRef = useRef<HTMLInputElement>(null);

  const [depositPaid, setDepositPaid] =
    useState(false);

  const [depositTime, setDepositTime] =
    useState(30 * 60);

  const [agreed, setAgreed] =
    useState(false);

  const [submitted, setSubmitted] =
    useState(false);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState("");

  const [fieldErrors, setFieldErrors] =
    useState<FieldErrors>({});

  const [restored, setRestored] =
    useState(false);

  /*
   * -------------------------------------------------------
   * WALLET BALANCE + REQUIRED DEPOSIT AMOUNT
   * -------------------------------------------------------
   * Pulls the merchant's current wallet balance and the
   * required security deposit amount so Step 3 can decide
   * whether a manual deposit is actually needed.
   */

  const [walletSettings, setWalletSettings] =
    useState<WalletSettings | null>(null);

  const [requiredDepositAmount, setRequiredDepositAmount] =
    useState<number>(DEFAULT_DEPOSIT_AMOUNT);

  const [depositInfoLoading, setDepositInfoLoading] =
    useState(true);

  const parsedWalletAmount = Number(walletSettings?.wallet?.amount ?? 0);
  const walletAmount = Number.isFinite(parsedWalletAmount) ? parsedWalletAmount : 0;

  useEffect(() => {
    const fetchDepositInfo = async () => {
      setDepositInfoLoading(true);

      try {
        const [walletRes, depositRes] = await Promise.all([
          walletSettingsDataApi(),
          getMerchantDepositAmountApi(),
        ]);

        setWalletSettings(walletRes?.data ?? null);        
        const amount = Number(depositRes?.data?.deposit_amount);

        setRequiredDepositAmount(
          Number.isFinite(amount) && amount > 0
            ? amount
            : DEFAULT_DEPOSIT_AMOUNT
        );
      } catch {
        // Fall back to the default deposit amount and no known
        // wallet balance — the manual deposit flow still works.
        setRequiredDepositAmount(DEFAULT_DEPOSIT_AMOUNT);
      } finally {
        setDepositInfoLoading(false);
      }
    };

    fetchDepositInfo();
  }, []);

  const hasSufficientBalance =
    !depositInfoLoading && walletAmount >= requiredDepositAmount;

  // If the merchant's existing wallet balance already covers the
  // required deposit, treat the deposit requirement as satisfied
  // automatically so they can continue the application.
  useEffect(() => {
    if (hasSufficientBalance && !depositPaid) {
      setDepositPaid(true);
    }
  }, [hasSufficientBalance, depositPaid]);

  useEffect(() => {
    let cancelled = false;
    profileVerificationApi().then(response => {
      if (cancelled) return;
      const doc = response?.document;
      if (!doc) return;
      const saved = DOCUMENT_TYPES.filter(({ apiPrefix }) => doc[`${apiPrefix}_front_image`] || doc[`${apiPrefix}_back_image`]);
      setSavedDocumentTypes(saved.map(({ id }) => id));
      if (saved.length) {
        setDocumentStatus(doc.status === "approved" ? "verified" : doc.status === "rejected" ? "rejected" : "pending");
      }
    }).catch(() => {
      if (!cancelled) setDocumentStatus("unavailable");
    }).finally(() => {
      if (!cancelled) setDocumentsLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  /*
   * -------------------------------------------------------
   * RESTORE APPLICATION (runs once on mount)
   * -------------------------------------------------------
   * Restores whatever step the user last completed along with
   * every field they had already filled in. Uploaded files
   * themselves can't survive localStorage.
   */

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);

      if (saved) {
        const parsed: Partial<PersistedApplication> = JSON.parse(saved);

        let hasSavedProgress = false;

        if (parsed.data) {
          setData((prev) => ({
            ...prev,
            ...parsed.data,
          }));
          hasSavedProgress = true;
        }

        setDepositPaid(Boolean(parsed.depositPaid));
        setAgreed(Boolean(parsed.agreed));

        if (
          typeof parsed.step === "number" &&
          parsed.step >= 1 &&
          parsed.step <= TOTAL_STEPS
        ) {
          setStep(parsed.step as Step);
          hasSavedProgress = true;
        }

        if (hasSavedProgress) {
          toast("Restored your previous progress.");
        }
      }
    } catch {
      // Ignore invalid local storage
    } finally {
      setRestored(true);
    }
  }, []);

  // Merge current authenticated user info into the form data
  // after we've attempted to restore any saved draft from
  // localStorage. We only set fields that are still empty so
  // saved progress takes precedence.
  useEffect(() => {
    if (!restored) return;

    try {
      const currentUser = getUserInfo();
      if (!currentUser) return;

      setData((prev) => ({
        fullName:
          prev.fullName || currentUser.name || currentUser.fullName || "",
        email: prev.email || currentUser.email || "",
        country: prev.country || currentUser.country || "",
        address: prev.address || currentUser.address || "",
      }));
    } catch (e) {
      // ignore errors reading user info
    }
  }, [restored]);

  /*
   * -------------------------------------------------------
   * SAVE APPLICATION
   * -------------------------------------------------------
   * Persists after the very first restore pass so a stale
   * empty state can't overwrite a save we haven't loaded yet.
   */

  useEffect(() => {
    if (!restored) return;

    try {
      const payload: PersistedApplication = {
        step,
        data,
        depositPaid,
        agreed,
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [restored, step, data, depositPaid, agreed]);

  /*
   * -------------------------------------------------------
   * DEPOSIT COUNTDOWN
   * -------------------------------------------------------
   */

  useEffect(() => {
    if (step !== 3 || depositPaid) {
      return;
    }

    if (depositTime <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setDepositTime((previous) =>
        previous > 0 ? previous - 1 : 0
      );
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [step, depositPaid, depositTime]);

  /*
   * -------------------------------------------------------
   * HELPERS
   * -------------------------------------------------------
   */

  const updateData = (
    field: keyof ApplicationData,
    value: string
  ) => {
    setData((previous) => ({
      ...previous,
      [field]: value,
    }));

    // Clear that field's error the moment the user starts fixing it.
    setFieldErrors((previous) => {
      if (!previous[field as string]) return previous;
      const next = { ...previous };
      delete next[field as string];
      return next;
    });
  };

  // ── Document upload helpers (front/back per doc type, same shape as
  //    VerifyProfilePage) ─────────────────────────────────────────────
  const triggerDocUpload = (docType: DocType, side: Side) => {
    setActiveDocType(docType);
    setActiveSide(side);
    // Let state settle before triggering click
    setTimeout(() => docInputRef.current?.click(), 0);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      toast.error("Choose a JPG, PNG or WebP image up to 5 MB.");
      return;
    }

    setDocuments((prev) => ({
      ...prev,
      [activeDocType]: {
        ...prev[activeDocType],
        [activeSide]: {
          file,
        },
      },
    }));

    setFieldErrors((previous) => {
      if (!previous[activeDocType]) return previous;
      const next = { ...previous };
      delete next[activeDocType];
      return next;
    });
  };

  const removeDocument = (docType: DocType, side: Side) => {
    setDocuments((prev) => ({
      ...prev,
      [docType]: {
        ...prev[docType],
        [side]: emptyDocSide(),
      },
    }));
  };

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(
      2,
      "0"
    )}:${String(remaining).padStart(2, "0")}`;
  };

  const completedStep = Math.max(
    step - 1,
    0
  );

  /*
   * -------------------------------------------------------
   * VALIDATION
   * -------------------------------------------------------
   * Validates a single step, updates the inline field errors,
   * the top banner message, and fires a toast on failure.
   */

  const runStepValidation = (targetStep: Step): boolean => {
    const errors = validateStep(
      targetStep,
      data,
      documents,
      depositPaid,
      agreed
    );

    setFieldErrors(errors);

    if (Object.keys(errors).length > 0) {
      const message = GENERIC_STEP_MESSAGES[targetStep];
      setError(message);
      toast.error(message);
      return false;
    }

    setError("");
    return true;
  };

  /*
   * -------------------------------------------------------
   * VALIDATE EVERY STEP AT ONCE
   * -------------------------------------------------------
   * Used right before final submission so we never send a
   * payload built from data that hasn't actually passed
   * validation (e.g. if the user edited an earlier step via
   * "Edit" on the review screen and left something blank).
   */

  const runFullValidation = (): { valid: boolean; failedStep?: Step; errors: FieldErrors } => {
    const allSteps: Step[] = [1, 2, 3, 4];

    for (const candidate of allSteps) {
      const errors = validateStep(
        candidate,
        data,
        documents,
        depositPaid,
        agreed
      );

      if (Object.keys(errors).length > 0) {
        return { valid: false, failedStep: candidate, errors };
      }
    }

    return { valid: true, errors: {} };
  };

  /*
   * -------------------------------------------------------
   * NEXT STEP
   * -------------------------------------------------------
   */

  const handleNext = () => {
    if (!runStepValidation(step)) {
      return;
    }

    // Data for the completed step is already in `data` (and will be
    // written to localStorage by the persistence effect above), so
    // simply advancing the step is enough to "save & continue".
    if (step < TOTAL_STEPS) {
      setStep((previous) =>
        (previous + 1) as Step
      );
    }
  };

  /*
   * -------------------------------------------------------
   * PREVIOUS
   * -------------------------------------------------------
   */

  const handlePrevious = () => {
    setError("");
    setFieldErrors({});

    if (step > 1) {
      setStep((previous) =>
        (previous - 1) as Step
      );
    }
  };

  /*
   * -------------------------------------------------------
   * FINAL SUBMIT
   * -------------------------------------------------------
   */

  const handleSubmit = async (
    event: FormEvent
  ) => {
    event.preventDefault();

    // Re-validate every step, not just the review step — the combined
    // payload we're about to send draws on data collected across
    // the whole flow, so all of it needs to be valid together.
    const fullResult = runFullValidation();

    if (!fullResult.valid) {
      setFieldErrors(fullResult.errors);

      const message = fullResult.failedStep
        ? GENERIC_STEP_MESSAGES[fullResult.failedStep]
        : "Please review your application before submitting.";

      setError(message);
      toast.error(message);

      if (fullResult.failedStep) {
        setStep(fullResult.failedStep);
      }

      return;
    }

    setLoading(true);
    setError("");

    try {
      // `data` already carries every field collected in Step 1, so
      // building the payload here naturally combines everything saved
      // from previous steps with the final state.
      const formData = new FormData();

      for (const key of ["fullName", "email", "country", "address"] as const) {
        formData.append(key, data[key]);
      }

      DOCUMENT_TYPES.forEach(({ id, apiPrefix }) => {
        const doc = documents[id];
        if (doc.front.file) {
          formData.append(`${apiPrefix}_front_image`, doc.front.file);
        }
        if (doc.back.file) {
          formData.append(`${apiPrefix}_back_image`, doc.back.file);
        }
      });

      formData.append("deposit_paid", depositPaid ? "1" : "0");
      formData.append("agreed_terms", agreed ? "1" : "0");

      await submitMerchantApplicationApi(formData);

      // Only clear the saved draft once the API has actually
      // accepted it — if the request fails below, the catch block
      // deliberately leaves localStorage untouched.
      localStorage.removeItem(STORAGE_KEY);

      toast.success("Application submitted successfully!");
      setSubmitted(true);
    } catch (err: any) {
      const apiMessage =
        err?.response?.data?.message ||
        (err?.response?.data?.errors &&
          // cast errors to a record so numeric indexing is allowed
          (Object.values(err.response.data.errors as Record<string, any>) as any)[0]?.[0]);

      const message =
        apiMessage ||
        "Unable to submit your application. Please try again.";

      // Intentionally NOT clearing localStorage here — the user's
      // progress stays saved so a failed request doesn't cost them
      // their entered information.
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  /*
   * -------------------------------------------------------
   * SUCCESS
   * -------------------------------------------------------
   */

  if (submitted) {
    return (
      <div className="merchant-success-page">

        <div className="merchant-success-card">

          <div className="success-eyebrow">
            <i className="fa-solid fa-store" />
            Merchant Application Received
          </div>

          <div className="success-check">
            <i className="fa-solid fa-check" />
          </div>

          <h1>
            Application Submitted
          </h1>

          <p>
            Your merchant application has been
            submitted successfully.
          </p>

          <span>
            Our team will review your application
            and notify you within 24 hours.
          </span>

          <div className="success-review-note">
            <i className="fa-solid fa-clock" />
            <span><strong>What happens next?</strong> Our verification team is reviewing your details.</span>
          </div>

          <button
            type="button"
            onClick={() =>
              window.location.href =
                "/dashboard/merchant"
            }
            className="merchant-purple-btn"
          >
            Go to Merchant Center
            <i className="fa-solid fa-arrow-right" />
          </button>

        </div>

      </div>
    );
  }

  return (
    <section className="merchant-application">

      {/* ===================================================
          HEADER
      ==================================================== */}

      <div className="application-top">

        <div className="application-heading">

          <div>
            <h1>
              Merchant Application
              {step === 4 && (
                <i className="fa-solid fa-circle-check verified-title" />
              )}
            </h1>

            <p>
              {step === 1 &&
                "Apply now and start your journey as a verified merchant on LuckySpin."}

              {step === 2 &&
                "Upload each document below. Anything already on file is shown automatically."}

              {step === 3 &&
                "A security deposit helps us maintain a safe and trusted P2P marketplace."}

              {step === 4 &&
                "Review all your information and submit your application."}
            </p>
          </div>

          <button
            type="button"
            className="application-guide-btn"
          >
            <span className="guide-info-icon">
              <i className="fa-solid fa-info" />
            </span>

            <span>
              <strong>
                Application Guide
              </strong>

              <small>
                Read requirements &amp; tips
              </small>
            </span>

            <i className="fa-solid fa-chevron-right" />
          </button>

        </div>

      </div>

      {/* ===================================================
          PROGRESS
      ==================================================== */}

      <ApplicationProgress
        current={step}
        onChange={(newStep) => {
          if (
            newStep < step ||
            newStep <= completedStep
          ) {
            setError("");
            setFieldErrors({});
            setStep(newStep as Step);
          }
        }}
      />

      {/* ===================================================
          ERROR
      ==================================================== */}

      {error && (
        <div className="application-error">
          <i className="fa-solid fa-circle-exclamation" />

          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      )}

      {/* ===================================================
          STEP CONTENT
      ==================================================== */}

      <form
        onSubmit={handleSubmit}
        className="application-form"
      >

        {step === 1 && (
          <StepOne
            data={data}
            updateData={updateData}
            fieldErrors={fieldErrors}
          />
        )}

        {step === 2 && (
          <StepDocuments
            documents={documents}
            documentsLoading={documentsLoading}
            documentStatus={documentStatus}
            savedDocumentTypes={savedDocumentTypes}
            activeDocType={activeDocType}
            setActiveDocType={setActiveDocType}
            fieldErrors={fieldErrors}
            onUpload={triggerDocUpload}
            onRemove={removeDocument}
          />
        )}

        {step === 3 && (
          <StepDeposit
            depositPaid={depositPaid}
            depositTime={depositTime}
            formatTime={formatTime}
            requiredDepositAmount={requiredDepositAmount}
            walletAmount={walletAmount}
            hasSufficientBalance={hasSufficientBalance}
            depositInfoLoading={depositInfoLoading}
          />
        )}

        {step === 4 && (
          <StepReview
            data={data}
            documents={documents}
            documentStatus={documentStatus}
            documentsLoading={documentsLoading}
            savedDocumentTypes={savedDocumentTypes}
            requiredDepositAmount={requiredDepositAmount}
            depositInfoLoading={depositInfoLoading}
            depositPaid={depositPaid}
            agreed={agreed}
            setAgreed={(value) => {
              setAgreed(value);
              setFieldErrors((previous) => {
                if (!previous.agreed) return previous;
                const next = { ...previous };
                delete next.agreed;
                return next;
              });
            }}
            agreedError={fieldErrors.agreed}
            onEdit={(targetStep) => {
              setError("");
              setFieldErrors({});
              setStep(targetStep);
            }}
          />
        )}

        {/* Single hidden file input shared by every document side in
            Step 2 — `activeDocType` / `activeSide` track which panel
            triggered it, same pattern as VerifyProfilePage. */}
        <input
          ref={docInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          style={{ display: "none" }}
          onChange={handleDocUpload}
        />

        {/* =================================================
            FOOTER ACTIONS
        ================================================== */}

        <div className="application-footer pt-5">

          <button
            type="button"
            className="application-prev-btn"
            onClick={handlePrevious}
            disabled={step === 1}
          >
            <i className="fa-solid fa-arrow-left" />

            Previous Step
          </button>

          <div className="application-step-counter">

            <strong>
              Step {step} of {TOTAL_STEPS}
            </strong>

            <div className="mini-progress">
              {STEPS.map(
                (_, index) => (
                  <span
                    key={index}
                    className={
                      index + 1 <= step
                        ? "active"
                        : ""
                    }
                  />
                )
              )}
            </div>

          </div>

          {step < 3 && (
            <button
              type="button"
              className="application-next-btn"
              onClick={handleNext}
            >
              Save &amp; Continue

              <i className="fa-solid fa-arrow-right" />
            </button>
          )}

          {step === 3 && (
            <button
              type="button"
              className="application-next-btn"
              onClick={handleNext}
              disabled={!depositPaid}
            >
              {hasSufficientBalance ? "Continue" : "I Have Deposited"}

              <i className="fa-solid fa-arrow-right" />
            </button>
          )}

          {step === 4 && (
            <button
              type="submit"
              className="application-next-btn"
              disabled={
                loading || !agreed
              }
            >
              {loading
                ? "Submitting..."
                : "Submit Application"}

              {!loading && (
                <i className="fa-solid fa-paper-plane" />
              )}
            </button>
          )}

        </div>

      </form>

    </section>
  );
}

/* =========================================================
   PROGRESS
========================================================= */

function ApplicationProgress({
  current,
  onChange,
}: {
  current: Step;
  onChange: (
    step: number
  ) => void;
}) {
  return (
    <div className="merchant-progress">

      {STEPS.map((title, index) => {
        const number =
          index + 1;

        const completed =
          number < current;

        const active =
          number === current;

        return (
          <React.Fragment key={title}>

            <button
              type="button"
              className={`progress-item ${
                active
                  ? "active"
                  : ""
              } ${
                completed
                  ? "completed"
                  : ""
              }`}
              onClick={() =>
                onChange(number)
              }
              disabled={
                number > current
              }
            >

              <span className="progress-circle">

                {completed ? (
                  <i className="fa-solid fa-check" />
                ) : (
                  number
                )}

              </span>

              <span className="progress-title">
                {title}
              </span>

            </button>

            {number < STEPS.length && (
              <span
                className={`progress-connector ${
                  number < current
                    ? "completed"
                    : ""
                }`}
              />
            )}

          </React.Fragment>
        );
      })}

    </div>
  );
}

/* =========================================================
   STEP 1 — BASIC INFORMATION
========================================================= */

function StepOne({
  data,
  updateData,
  fieldErrors,
}: {
  data: ApplicationData;
  updateData: (
    field: keyof ApplicationData,
    value: string
  ) => void;
  fieldErrors: FieldErrors;
}) {

  const options = useMemo(() => countryList().getData() as Option[], []);
  const [country, setCountry] = useState<Option | null>(null);
  const [countryTouched, setCountryTouched] = useState(false);

  // Keep the react-select value in sync with `data.country`
  // (handles restoring from localStorage on mount).
  useEffect(() => {
    if (data.country && (!country || country.label !== data.country)) {
      const match = options.find(
        (option) => option.label === data.country
      );

      if (match) {
        setCountry(match);
      }
    }
  }, [data.country, options]); // eslint-disable-line react-hooks/exhaustive-deps

  const countryError =
    fieldErrors.country ||
    (countryTouched && !country ? "Country is required." : undefined);

  return (
    <>
      <div className="application-card application-card--basic">

        <div className="card-heading">
          <h2>Basic Information</h2>

          <p>
            Provide your basic details to get started.
          </p>
        </div>

        <div className="row g-4 basic-information-grid">

          <div className="col-lg-4 basic-form-column">

            <Input
              label="Full Name"
              required
              value={data.fullName}
              placeholder="Your Full Name"
              error={fieldErrors.fullName}
              onChange={(value) =>
                updateData(
                  "fullName",
                  value
                )
              }
            />

            <Input
              label="Email Address"
              required
              type="email"
              value={data.email}
              placeholder="your.email@example.com"
              success
              error={fieldErrors.email}
              onChange={(value) =>
                updateData(
                  "email",
                  value
                )
              }
            />

            

          </div>

          <div className="col-lg-4 basic-form-column">

            <div className={`input-wrapper pt-4 pt-md-0 ${countryError ? "has-error" : ""}`}>
              <label>Country <span className="text-danger fs-4">*</span></label>
              <input type="hidden" name="auth-country" value={country?.label ?? ""} />
              <div className="input-single">
                <ReactSelect
                  instanceId="authCountry"
                  options={options}
                  value={country}
                  onChange={(v) => {
                    const selected = v as Option | null;
                    setCountry(selected);
                    setCountryTouched(true);
                    updateData("country", selected?.label ?? "");

                  }}
                  onBlur={() => setCountryTouched(true)}
                  placeholder="Select Country"
                  isSearchable
                  className="w-100 fs-6"
                  classNamePrefix="rs"
                />
                <i className="fa-solid fa-globe" />
              </div>
              <FieldError message={countryError} />
            </div>

            <Textarea
              label="Address"
              required
              value={data.address}
              placeholder="Your Address"
              error={fieldErrors.address}
              onChange={(value) =>
                updateData(
                  "address",
                  value
                )
              }
            />


          </div>

          <div className="col-lg-4 basic-information-aside">
            <SideIllustration
              icon="fa-solid fa-id-card"
              title="Start Your Merchant Journey"
              text="Fill the form carefully and attach accurate information. Our team will review your application within 24 hours."
            />

          </div>

        </div>

        <InfoBar>
          All information will be kept secure and used only for verification purposes.
        </InfoBar>

      </div>

      <BenefitsCard />

    </>
  );
}

type DocumentStatus = "missing" | "verified" | "pending" | "rejected" | "unavailable";

function DocumentStatusMessage({ status }: { status: DocumentStatus }) {
  const messages = {
    missing: "No verification document attached.",
    verified: "Your document is verified.",
    pending: "Your document is under review.",
    rejected: "Your document was not approved. Upload a new document.",
    unavailable: "Document status could not be loaded.",
  };
  return (
    <p className={`merchant-document-status${status === "verified" ? " is-verified" : ""}`} role="status">
      <i className={`fa-solid ${status === "verified" ? "fa-circle-check" : "fa-circle-info"}`} aria-hidden="true" />
      {messages[status]}
    </p>
  );
}

function StepDocuments({
  documents, documentsLoading, documentStatus, savedDocumentTypes, activeDocType, setActiveDocType, fieldErrors, onUpload, onRemove,
}: {
  documents: DocumentsState;
  documentsLoading: boolean;
  documentStatus: DocumentStatus;
  savedDocumentTypes: DocType[];
  activeDocType: DocType;
  setActiveDocType: (docType: DocType) => void;
  fieldErrors: FieldErrors;
  onUpload: (docType: DocType, side: Side) => void;
  onRemove: (docType: DocType, side: Side) => void;
}) {
  const selectedStatus = savedDocumentTypes.includes(activeDocType) || documentStatus === "unavailable"
    ? documentStatus
    : "missing";
  const canUpload = selectedStatus === "missing" || selectedStatus === "rejected";
  return (
    <div className="application-card">
      <div className="card-heading"><h2>Document Verification</h2></div>
      {documentsLoading ? <p role="status">Checking document status…</p> : (
        <>
          <div className="merchant-document-tabs" role="group" aria-label="Document type">
            {DOCUMENT_TYPES.map(doc => (
              <button key={doc.id} type="button" aria-pressed={activeDocType === doc.id}
                onClick={() => setActiveDocType(doc.id)}>
                {doc.title}
                {savedDocumentTypes.includes(doc.id) && (
                  <i className={`fa-solid ${documentStatus === "verified" ? "fa-circle-check" : "fa-file-lines"}`} aria-hidden="true" />
                )}
              </button>
            ))}
          </div>
          {!canUpload ? <DocumentStatusMessage status={selectedStatus} /> : (
            <>
              {selectedStatus === "rejected" && <DocumentStatusMessage status={selectedStatus} />}
              <div className="merchant-document-fields">
                {(["front", "back"] as const).map(side => {
                  const file = documents[activeDocType][side].file;
                  return (
                    <div className="merchant-document-field" key={side}>
                      <strong>{side === "front" ? "Front side" : "Back side"}</strong>
                      {file && <span>{file.name}</span>}
                      <div className="d-flex align-items-center flex-wrap gap-2">
                        <button type="button" className="btn btn-warning btn-sm" onClick={() => onUpload(activeDocType, side)}>
                          {file ? "Replace file" : "Upload image"}
                        </button>
                        {file && <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => onRemove(activeDocType, side)}>Remove</button>}
                      </div>
                    </div>
                  );
                })}
              </div>
              <small>JPG, PNG or WebP · Up to 5 MB per image</small>
              <FieldError message={fieldErrors[activeDocType]} />
            </>
          )}
        </>
      )}
    </div>
  );
}

/* =========================================================
   STEP 3 — SECURITY DEPOSIT
========================================================= */

function StepDeposit({
  depositPaid,
  depositTime,
  formatTime,
  requiredDepositAmount,
  walletAmount,
  hasSufficientBalance,
  depositInfoLoading,
}: {
  depositPaid: boolean;
  depositTime: number;
  formatTime: (
    seconds: number
  ) => string;
  requiredDepositAmount: number;
  walletAmount: number;
  hasSufficientBalance: boolean;
  depositInfoLoading: boolean;
}) {

  const router = useRouter();

  const onDepositClick = () => {
        router.push("/dashboard/wallet/?tab=tab2");
  };

  return (
    <div className="deposit-layout">

      <div className="deposit-left">

        <div className="application-card">

          <div className="card-heading deposit-section-heading">
            <h2><i className="fa-solid fa-shield-halved" aria-hidden="true" /> Security Deposit</h2>

            <p>
              A security deposit helps us maintain a safe and trusted P2P marketplace.
            </p>
          </div>

          <div className="deposit-information">

            <h3>
              Deposit Information
            </h3>

            <div className="deposit-info-grid">

              <div className="required-deposit">

                <small>
                  Security Deposit Amount
                </small>

                <div className="deposit-amount">

                  <span className="deposit-shield">
                    <i className="fa-solid fa-shield-halved" />
                  </span>

                  <strong>
                    {depositInfoLoading ? "--" : requiredDepositAmount}
                  </strong>

                  <span>
                    USD
                  </span>

                </div>

                <b>
                  Refundable
                </b>

              </div>

              <div className="required-deposit">

                <small>
                  Your Wallet Balance
                </small>

                <div className="deposit-amount">

                  <span className="deposit-shield">
                    <i className="fa-solid fa-wallet" />
                  </span>

                  <strong>
                    {depositInfoLoading ? "--" : walletAmount.toFixed(2)}
                  </strong>

                  <span>
                    USD
                  </span>

                </div>

                {!depositInfoLoading && (
                  <b className={hasSufficientBalance ? "text-success" : "text-warning"}>
                    {hasSufficientBalance ? "Sufficient" : "Insufficient"}
                  </b>
                )}

              </div>

              <div className="deposit-purpose">

                <strong>
                  Purpose
                </strong>

                <Purpose text="Build trust & credibility" />
                <Purpose text="Protect buyers & sellers" />
                <Purpose text="Ensure fair trading" />
                <Purpose text="100% refundable" />

              </div>

            </div>

          </div>

        </div>

        <div className="application-card">

          <div className="card-heading">
            <h2>How It Works</h2>
          </div>

          <div className="deposit-steps">

            <DepositStep
              icon="fa-solid fa-wallet"
              title="Make Deposit"
              text={`Deposit ${requiredDepositAmount} USD to the provided address, or use an existing wallet balance that already covers it.`}
            />

            <i className="fa-solid fa-arrow-right deposit-arrow" />

            <DepositStep
              icon="fa-solid fa-shield-halved"
              title="System Verification"
              text="Our system will verify your payment or balance."
            />

            <i className="fa-solid fa-arrow-right deposit-arrow" />

            <DepositStep
              icon="fa-solid fa-store"
              title="Start Deal"
              text="Once verified, you can create ads and trade."
            />

            <i className="fa-solid fa-arrow-right deposit-arrow" />

            <DepositStep
              icon="fa-solid fa-rotate-left"
              title="Refund Anytime"
              text="You can withdraw your deposit anytime."
            />

          </div>

          <InfoBar>
            Your deposit is safe with us and will be refunded to your wallet when you request.
          </InfoBar>

        </div>

      </div>

      <div className="deposit-payment">

        {depositInfoLoading && (
          <div className="payment-card">
            <div className="card-heading">
              <h2>Checking Your Balance</h2>
              <p>
                Hang tight while we check your wallet balance against the required security deposit.
              </p>
            </div>
          </div>
        )}

        {!depositInfoLoading && hasSufficientBalance && (
          <div className="payment-card">

            <div className="card-heading">
              <h2><i className="fa-solid fa-circle-check" aria-hidden="true" /> No Separate Deposit Needed</h2>

              <p>
                Your wallet balance already covers the required security deposit.
              </p>
            </div>

            <div className="pay-box">
              <small>
                Your Wallet Balance
              </small>

              <strong>
                <span className="usd-dot">
                  $
                </span>

                {walletAmount.toFixed(2)} USD
              </strong>
            </div>

            <div className="payment-status">
              <div>
                <strong>
                  Balance Covers Deposit
                </strong>

                <small>
                  Required: {requiredDepositAmount} USD
                </small>
              </div>

              <span className="paid-status">
                <i className="fa-solid fa-check" />
                Ready
              </span>
            </div>

            <InfoBar>
              You do not need to send a separate deposit. Click &quot;Continue&quot; below to move on with your application.
            </InfoBar>

          </div>
        )}

        {!depositInfoLoading && !hasSufficientBalance && (
          <div className="payment-card">
            {/* Show deposit button or instructions here for users who need to make a deposit. */}
            <div className="card-heading">
              <h2>Deposit Required</h2>

              <p>
                Your wallet balance does not cover the required security deposit. Please make a deposit to proceed.
              </p>
            </div>

            <div className="pay-box">
              <small>
                Security Deposit Amount
              </small>

              <strong>
                <span className="usd-dot">
                  $
                </span>

                {requiredDepositAmount} USD
              </strong>
            </div>

            <button
              type="button"
              className="merchant-purple-btn"
              onClick={onDepositClick}
            >
              I Have Deposited
            </button>

            <InfoBar>
              After making the deposit, click &quot;I Have Deposited&quot; to verify and continue with your application.
            </InfoBar>
          </div>
        )}

      </div>

    </div>
  );
}

/* =========================================================
   STEP 4 — REVIEW & SUBMIT
========================================================= */

function StepReview({
  data,
  documents,
  documentStatus,
  documentsLoading,
  savedDocumentTypes,
  requiredDepositAmount,
  depositInfoLoading,
  depositPaid,
  agreed,
  setAgreed,
  agreedError,
  onEdit,
}: {
  data: ApplicationData;
  documents: DocumentsState;
  documentStatus: DocumentStatus;
  documentsLoading: boolean;
  savedDocumentTypes: DocType[];
  requiredDepositAmount: number;
  depositInfoLoading: boolean;
  depositPaid: boolean;
  agreed: boolean;
  setAgreed: (
    value: boolean
  ) => void;
  agreedError?: string;
  onEdit: (
    step: Step
  ) => void;
}) {
  const hasNewDocuments = DOCUMENT_TYPES.some(({ id }) => documents[id].front.file || documents[id].back.file);
  const missingDocuments = DOCUMENT_TYPES.filter(({ id }) =>
    !savedDocumentTypes.includes(id) && !documents[id].front.file && !documents[id].back.file
  );

  return (
    <div className="review-page">

      <div className="review-card">

        <div className="review-header">

          <div>
            <h2>
              Review Your Application
            </h2>

            <p>
              Please verify all the information before final submission.
            </p>
          </div>

          <span className="review-good">
            <i className="fa-solid fa-check" />
            All information looks good
          </span>

        </div>

        <div className="review-grid">

          <ReviewInformation
            icon="fa-solid fa-user"
            title="Personal Information"
            step={1}
            onEdit={onEdit}
            rows={[
              ["Full Name", data.fullName],
              ["Email", data.email],
              ["Country", data.country],
            ]}
          />

          <div className="review-section">

            <ReviewSectionHeader
              icon="fa-solid fa-file-lines"
              title="Document Verification"
              onEdit={() =>
                onEdit(2)
              }
            />

            {documentsLoading ? (
              <p className="merchant-document-status" role="status">Checking document status…</p>
            ) : (
              <>
                {hasNewDocuments ? (
                  <p className="merchant-document-status">Documents attached for review.</p>
                ) : documentStatus !== "missing" && (
                  <DocumentStatusMessage status={documentStatus} />
                )}
                {documentStatus !== "unavailable" && missingDocuments.length > 0 && (
                  <ul className="review-missing-documents" aria-label="Documents not submitted">
                    {missingDocuments.map(({ id, title }) => (
                      <li key={id}>
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        <span>{title}</span>
                        <b>Not submitted</b>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

          </div>

        </div>

      </div>

      <div className="review-bottom-grid">

        <div className="review-section deposit-review">

          <ReviewSectionHeader
            icon="fa-solid fa-shield-halved"
            title="Security Deposit Summary"
            onEdit={() =>
              onEdit(3)
            }
          />

          <div className="review-deposit-amount">
            <i className="fa-solid fa-wallet" aria-hidden="true" />
            <div>
              <span>Security Deposit Amount</span>
              <strong>{depositInfoLoading ? "Loading…" : `${requiredDepositAmount.toFixed(2)} USD`}</strong>
            </div>
          </div>

          <div className="review-deposit-meta">
            <span className={depositPaid ? "is-ready" : undefined}>
              <i className={`fa-solid ${depositPaid ? "fa-circle-check" : "fa-clock"}`} aria-hidden="true" />
              {depositPaid ? "Ready to submit" : "Deposit pending"}
            </span>
            <span className="is-ready">
              <i className="fa-solid fa-rotate-left" aria-hidden="true" />
              100% refundable
            </span>
          </div>

        </div>

        <div className="review-section">

          <h3>
            {"What You'll Get as Merchant"}
          </h3>

          <div className="review-benefits">

            <ReviewBenefit
              icon="fa-solid fa-store"
              title="Create Ads"
              text="Buy & Sell USD"
            />

            <ReviewBenefit
              icon="fa-solid fa-coins"
              title="Earn 2%"
              text="Commission"
            />

            <ReviewBenefit
              icon="fa-solid fa-shield-halved"
              title="Start Deal"
              text="& Protection"
            />

            <ReviewBenefit
              icon="fa-solid fa-circle-check"
              title="Verified Badge"
              text="& More Trust"
            />

          </div>

        </div>

      </div>

      <div className="important-review-note">

        <div className="blue-info">
          <i className="fa-solid fa-info" />
        </div>

        <div>
          <strong>
            Important Note
          </strong>

          <p>
            Once you submit, our team will review your application within 24 hours. You will be notified via email and dashboard.
          </p>
        </div>

      </div>

      <div className="review-confirmation mb-4">
        <label className="agreement">

          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) =>
              setAgreed(
                event.target.checked
              )
            }
          />

          <span className="custom-checkbox">
            {agreed && (
              <i className="fa-solid fa-check" />
            )}
          </span>

          <span>
            I confirm that all the information
            provided is accurate and I agree to
            the{" "}
            <Link href="#">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link href="#">
              P2P Policy
            </Link>
            .
          </span>

        </label>

        <div className="secure-submit">

          <div>
            <i className="fa-solid fa-shield-halved" />
          </div>

          <span>
            <strong>
              Your data is 100% secure
            </strong>

            <small>
              We never share your information
            </small>
          </span>

        </div>
      </div>

      <FieldError message={agreedError} />

    </div>
  );
}

/* =========================================================
   INPUT COMPONENTS
========================================================= */

function Input({
  label,
  required,
  value,
  placeholder,
  helper,
  success,
  icon,
  type,
  error,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  placeholder?: string;
  helper?: string;
  success?: boolean;
  icon?: string;
  type?: string;
  error?: string;
  onChange: (
    value: string
  ) => void;
}) {
  return (
    <div className="field-group">

      <label className="field-label">
        {label}

        {required && <b>*</b>}
      </label>

      <div className="field-input-wrapper">

        {icon && (
          <i
            className={`field-left-icon ${icon}`}
          />
        )}

        <input
          type={type ?? 'text'}
          value={value}
          placeholder={placeholder}
          onChange={(event) =>
            onChange(
              event.target.value
            )
          }
          className={[
            icon ? "has-left-icon" : "",
            error ? "has-error" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        />

        {success && value && !error && (
          <i className="fa-solid fa-circle-check field-success" />
        )}

      </div>

      {helper && !error && (
        <small className="field-helper">
          {helper}
        </small>
      )}

      <FieldError message={error} />

    </div>
  );
}

function Textarea({
  label,
  required,
  value,
  placeholder,
  error,
  onChange,
}: {
  label: string;
  required?: boolean;
  value: string;
  placeholder?: string;
  error?: string;
  onChange: (
    value: string
  ) => void;
}) {
  return (
    <div className="field-group">

      <label className="field-label">
        {label}

        {required && <b>*</b>}
      </label>

      <textarea
        value={value}
        placeholder={placeholder}
        className={error ? "has-error" : ""}
        onChange={(event) =>
          onChange(
            event.target.value
          )
        }
      />

      <FieldError message={error} />

    </div>
  );
}

/* =========================================================
   BENEFITS
========================================================= */

function BenefitsCard() {
  return (
    <div className="application-card benefits-card">

      <div className="card-heading">
        <h2>
          {"What You'll Get as a Merchant"}
        </h2>
      </div>

      <div className="row g-3">

        <Benefit
          icon="fa-solid fa-store"
          title="Create Ads"
          text="Create Buy & Sell ads and reach thousands of active traders."
        />

        <Benefit
          icon="fa-solid fa-coins"
          title="Earn 2% Commission"
          text="Get 2% commission on every completed order from your ads."
        />

        <Benefit
          icon="fa-solid fa-shield-halved"
          title="Secure & Safe"
          text="Advanced security system to protect your funds and transactions."
        />

        <Benefit
          icon="fa-solid fa-chart-line"
          title="Business Growth"
          text="Increase your visibility and grow your P2P trading business."
        />

      </div>

    </div>
  );
}

function Benefit({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="col-sm-6 col-xl-3">

      <div className="benefit-card">

        <div className="benefit-icon">
          <i className={icon} />
        </div>

        <h3>{title}</h3>

        <p>{text}</p>

      </div>

    </div>
  );
}

/* =========================================================
   SIDE ILLUSTRATION
========================================================= */

function SideIllustration({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="side-illustration">

      <div className="side-icon-art">
        <i className={icon} />

        <span>
          <i className="fa-solid fa-shield-halved" />
        </span>
      </div>

      <h3>{title}</h3>

      <p>{text}</p>

    </div>
  );
}

/* =========================================================
   INFO BAR
========================================================= */

function InfoBar({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="application-info-bar">

      <span>
        <i className="fa-solid fa-info" />
      </span>

      <p>{children}</p>

    </div>
  );
}

/* =========================================================
   DEPOSIT
========================================================= */

function Purpose({
  text,
}: {
  text: string;
}) {
  return (
    <div className="purpose-row">

      <i className="fa-solid fa-circle-check" />

      <span>{text}</span>

    </div>
  );
}

function DepositStep({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="deposit-step">

      <div>
        <i className={icon} />
      </div>

      <strong>{title}</strong>

      <p>{text}</p>

    </div>
  );
}

/* =========================================================
   REVIEW
========================================================= */

function ReviewInformation({
  icon,
  title,
  step,
  rows,
  onEdit,
}: {
  icon: string;
  title: string;
  step: Step;
  rows: [string, string][];
  onEdit: (
    step: Step
  ) => void;
}) {
  return (
    <div className="review-section">

      <ReviewSectionHeader
        icon={icon}
        title={title}
        onEdit={() =>
          onEdit(step)
        }
      />

      {rows.map(
        ([label, value]) => (
          <div
            className="review-row"
            key={label}
          >
            <span>
              <i className="fa-solid fa-circle-check" />
              {label}
            </span>

            <strong>
              {value || "-"}
            </strong>
          </div>
        )
      )}

    </div>
  );
}

function ReviewSectionHeader({
  icon,
  title,
  onEdit,
}: {
  icon: string;
  title: string;
  onEdit: () => void;
}) {
  return (
    <div className="review-section-header">

      <div>
        <span>
          <i className={icon} />
        </span>

        <strong>
          {title}
        </strong>
      </div>

      <button
        type="button"
        onClick={onEdit}
      >
        <i className="fa-solid fa-pen" />
        Edit
      </button>

    </div>
  );
}

function ReviewBenefit({
  icon,
  title,
  text,
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="review-benefit">
      <i className={icon} />
      <div>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </div>
  );
}
