"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  allCountries,
  type CountryTelephoneData,
} from "country-telephone-data";

// ─── Types ────────────────────────────────────────────────────────────────────

type Profile = {
  user_id: string;
  username: string;
  avatarSrc: string;
  totalWins: string;
  winsDue: string;
};

type Balance = {
  total: string;
  real: string;
  bonus: string;
  pendingWithdrawals: string;
};

type PersonalInfo = {
  name: string;
  email: string;
  emailVerified: boolean;
  countryCode: string;
  phone: string;
  phoneVerified: boolean;
};

type SecurityInfo = {
  lastChangeText: string;
};

type AccountPageProps = {
  title?: string;
  isVerified: number;
  profile: Profile;
  balance: Balance;
  personalInfo: PersonalInfo;
  security: SecurityInfo;
  onWalletClick?: () => void;
  onWithdrawalClick?: () => void;
  onSavePersonalInfo?: (data: PersonalInfo) => void;
  onSaveSecurity?: (payload: {
    oldPassword: string;
    password: string;
    confirmPassword: string;
    twoStepEnabled: boolean;
  }) => void;
  onAvatarChange?: () => void;
  onAvatarDelete?: () => void;
};

// ─── Root page ────────────────────────────────────────────────────────────────

export default function AccountPage({
  title = "Account",
  isVerified,
  profile,
  balance,
  personalInfo,
  security,
  onWalletClick,
  onWithdrawalClick,
  onSavePersonalInfo,
  onSaveSecurity,
  onAvatarChange,
  onAvatarDelete,
}: AccountPageProps) {
  return (
    <div className="content-area account-page-content flex-grow-1 px-xl-0 px-2">
      <div className="account-page-heading">
        <div className="account-page-heading-copy">
          <span className="account-page-heading-icon" aria-hidden="true"><i className="fa-solid fa-user" /></span>
          <div>
            <h2>{title}</h2>
            <p>Manage your profile, security and account settings.</p>
          </div>
        </div>
        <div className="account-page-breadcrumb"><Link href="/dashboard" aria-label="Dashboard"><i className="fa-solid fa-house" /></Link><span>/</span> My Account</div>

        {isVerified == 3 && 
          <Link
            href="/dashboard/verify-profile"
            className="btn--primary py-2 px-3 text-sm d-flex align-items-center justify-content-center"
          >
            Verify Profile
          </Link>
        }
        {/* {isVerified == 1 && 
          <div className="verified-status d-flex align-items-center">
            <i className="fas fa-check-circle chk fs-5" />
            <span className="ps-2">Verified</span>
          </div>
        } */}
        {isVerified == 2 && 
          <div className="verified-status d-flex align-items-center">
            {/* pending verification  */}
            <i className="fas fa-hourglass-half chk fs-5" />
            <span className="ps-2">Pending verification</span>
          </div>
        }
      </div>

      <div className="account-form-box-items">
        <ProfileCard profile={profile} isVerified={isVerified} />
        <BalanceCard
          isVerified={isVerified}
          balance={balance}
          onWalletClick={onWalletClick}
          onWithdrawalClick={onWithdrawalClick}
        />
      </div>

      <div className="account-edit-box-items">
        <section className="account-edit-section">
          <div className="account-edit-heading">
            <span className="account-edit-heading-icon" aria-hidden="true"><i className="fa-regular fa-pen-to-square" /></span>
            <div><h2>Edit Profile</h2><p>Update your personal information and account details.</p></div>
          </div>
          <div className="account-edit-panel">
            <EditProfile
              avatarSrc={profile.avatarSrc}
              onAvatarChange={onAvatarChange}
              onAvatarDelete={onAvatarDelete}
            />
            <PersonalInfoForm
              defaultValue={personalInfo}
              onSave={onSavePersonalInfo}
            />
          </div>
        </section>
        <AccountVerification email={personalInfo.email} emailVerified={personalInfo.emailVerified} kycStatus={isVerified} />
        <SecuritySettings
          defaultValue={security}
          onSave={onSaveSecurity}
        />
      </div>
    </div>
  );
}

// ─── ProfileCard ──────────────────────────────────────────────────────────────

function ProfileCard({ profile, isVerified }: { profile: Profile; isVerified: number; }) {
  const copyUserId = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(profile.user_id);
    }
  };

  return (
    <div className="user-profile-card">
      <div className="user-header">
        <div className="account-avatar-wrap position-relative">
        <Image
          src={profile.avatarSrc}
          alt="User"
          width={128}
          height={128}
          className="rounded-circle"
        />

        <i
          className="fas fa-check-circle chk fs-5 position-absolute bottom-0 end-0 z_index_99"
        />
      </div>
        <div className="user-name-wrapper">
          <h4 className="username">User ID:</h4>
          <div className="account-user-id"><span>{profile.user_id}</span><button type="button" onClick={copyUserId} aria-label="Copy user ID"><i className="fa-regular fa-copy" /></button></div>
          <div className="account-username">{profile.username}</div>
          {isVerified === 1 && <span className="account-verified-pill"><i className="fa-regular fa-circle-check" /> Verified</span>}
        </div>
      </div>

      <div className="user-stats">
        <div className="stat-row">
          <span><i className="fa-solid fa-trophy" /> Total All-Time Wins</span>
          <span className="val">{profile.totalWins}</span>
        </div>
        <div className="stat-row">
          <span><i className="fa-solid fa-coins" /> Wins Due</span>
          <span className="val">{profile.winsDue}</span>
        </div>
      </div>
    </div>
  );
}

// ─── BalanceCard ──────────────────────────────────────────────────────────────

function BalanceCard({
  isVerified,
  balance,
  onWalletClick,
  onWithdrawalClick,
}: {
  isVerified: number;
  balance: Balance;
  onWalletClick?: () => void;
  onWithdrawalClick?: () => void;
}) {
  return (
    <div className="balance-card">
      <div className="balance-header d-flex justify-content-between">
        <div className="account-balance-heading">
          <span className="label">Account Balance</span>
          <h2 className="amount">{balance.total}</h2>
        </div>
        {/* show verification status if not verified */}
        {isVerified !== 1 && (
          <div className="verification-status">
            <span className="badge bg-warning text-dark">Not Verified</span>
          </div>
        )}
        {isVerified === 1 && (
          <div className="verification-status">
            <span className="badge bg-success">Verified</span>
          </div>
        )}
      </div>

      <div className="balance-breakdown">
        <div className="item real-money-item">
          <i className="fa-solid fa-coins" />
          <span className="text">Real Money <b>{balance.real}</b></span>
        </div>
        <div className="item bonus-money-item">
          <i className="fa-solid fa-gift" />
          <span className="text">Bonus Money <b>{balance.bonus}</b></span>
        </div>
        <div className="item pending-money-item">
          <i className="fa-regular fa-clock" />
          <span className="text">Pending Withdrawals <b>{balance.pendingWithdrawals}</b></span>
        </div>
      </div>

      <div className="action-buttons">
        <Link href="/dashboard/wallet/?tab=tab2">
          <button className="account-action-btn account-deposit-btn" type="button">
            <i className="fa-solid fa-coins" /> Deposit <i className="fas fa-arrow-right" />
          </button>
        </Link>
        <Link href="/dashboard/wallet?tab=tab5">
          <button className="account-action-btn" type="button">
            <i className="fas fa-wallet" /> Withdraw
          </button>
        </Link>
        <Link href="/dashboard/wallet?tab=tab3">
          <button className="account-action-btn" type="button">
            <i className="fas fa-right-left" /> P2P <i className="fas fa-arrow-right" />
          </button>
        </Link>
        <Link href="/dashboard/wallet?tab=tab4">
          <button className="account-action-btn" type="button">
            <i className="fas fa-paper-plane" /> Transfer
          </button>
        </Link>
      </div>
    </div>
  );
}

function AccountVerification({ email, emailVerified, kycStatus }: { email: string; emailVerified: boolean; kycStatus: number }) {
  const kycLabel = kycStatus === 1 ? "Verified" : kycStatus === 2 ? "Under Review" : "Not Submitted";
  const kycAction = kycStatus === 1 ? "View KYC" : kycStatus === 2 ? "View Status" : "Submit KYC";
  return (
    <section className="account-verification-section">
      <div className="account-verification-heading">
        <i className="fa-solid fa-shield-halved" aria-hidden="true" />
        <div><h2>Account Verification</h2><p>Complete verification to secure your account and unlock full features.</p></div>
      </div>
      <div className="account-verification-list">
        <div className="account-verification-row">
          <span className="verification-row-icon"><i className="fa-regular fa-envelope" /></span>
          <div className="verification-row-copy"><h3>Email Verification</h3><p>Verify your email to keep your account secure.</p></div>
          <span className={`verification-status-pill ${emailVerified ? "is-verified" : "is-pending"}`}><i className={`fa-regular ${emailVerified ? "fa-circle-check" : "fa-circle-exclamation"}`} />{emailVerified ? "Verified" : "Not Verified"}</span>
          {!emailVerified && <Link className="verification-action" href={`/verify-email?email=${encodeURIComponent(email)}`}>Verify Now <i className="fa-solid fa-arrow-right" /></Link>}
        </div>
        <div className="account-verification-row">
          <span className="verification-row-icon"><i className="fa-regular fa-address-card" /></span>
          <div className="verification-row-copy"><h3>KYC Verification</h3><p>Verify your identity to increase account limit and trust.</p></div>
          <span className={`verification-status-pill ${kycStatus === 1 ? "is-verified" : kycStatus === 2 ? "is-pending" : "is-unsubmitted"}`}><i className={`fa-regular ${kycStatus === 1 ? "fa-circle-check" : kycStatus === 2 ? "fa-clock" : "fa-circle-user"}`} />{kycLabel}</span>
          <Link className="verification-action" href="/dashboard/verify-profile">{kycAction} <i className="fa-solid fa-arrow-right" /></Link>
        </div>
      </div>
    </section>
  );
}

// ─── EditProfile (avatar section) ────────────────────────────────────────────

function EditProfile({
  avatarSrc,
  onAvatarChange,
  onAvatarDelete,
}: {
  avatarSrc: string;
  onAvatarChange?: () => void;
  onAvatarDelete?: () => void;
}) {
  return (
    <div className="edit-profile-box">
      <div className="profile-card">
        <div className="avatar-section">
          <div className="text-content">
            <h2 className="title">Avatar</h2>
            <p className="subtitle">Edit your profile picture</p>
          </div>

          <div className="avatar-container">
            <div className="avatar-img-wrapper">
              <Image
                src={avatarSrc || "/images/avatar/one.png"}
                alt="Profile"
                width={70}
                height={70}
              />
            </div>

            {/* Edit button – triggers file input in parent via callback */}
            <button
              className="action-btn edit-btn"
              type="button"
              title="Edit Avatar"
              onClick={onAvatarChange}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </button>

            {/* Delete button */}
            <button
              className="action-btn delete-btn"
              type="button"
              title="Delete Avatar"
              onClick={onAvatarDelete}
            >
              <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                <line x1="10" y1="11" x2="10" y2="17" />
                <line x1="14" y1="11" x2="14" y2="17" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── PersonalInfoForm ─────────────────────────────────────────────────────────

function PersonalInfoForm({
  defaultValue,
  onSave,
}: {
  defaultValue: PersonalInfo;
  onSave?: (data: PersonalInfo) => void;
}) {
  const [form, setForm] = useState<PersonalInfo>(defaultValue);

  // Keep in sync when the account data finishes loading.
  useEffect(() => {
    setForm(defaultValue);
  }, [defaultValue.name, defaultValue.email, defaultValue.emailVerified, defaultValue.countryCode, defaultValue.phone, defaultValue.phoneVerified]);

  const update = <K extends keyof PersonalInfo>(key: K, value: PersonalInfo[K]) =>
    setForm((p) => ({ ...p, [key]: value }));
  const selectedCountry = allCountries.find((country: CountryTelephoneData) => `+${country.dialCode}` === form.countryCode);
  const countryFlag = (iso2?: string) => iso2
    ? String.fromCodePoint(...iso2.toUpperCase().split("").map((char) => 127397 + char.charCodeAt(0)))
    : "🌐";

  return (
    <div className="personal-info-wrapper">
      <div className="info-header">
        <div className="text-group">
          <span className="personal-info-icon" aria-hidden="true"><i className="fa-regular fa-address-card" /></span>
          <h2>Personal Information</h2>
        </div>
      </div>

      <form className="info-form" onSubmit={(e) => e.preventDefault()}>
        <div className="field-group">
          <label>Your Name <span className="required-mark">*</span></label>
          <div className="field-control"><i className="fa-solid fa-user" aria-hidden="true" /><input type="text" placeholder="Your name" value={form.name} onChange={(e) => update("name", e.target.value)} /></div>
        </div>

        <div className="field-group">
          <label>Email Address <span className="required-mark">*</span></label>
          <div className="field-control has-status"><i className="fa-regular fa-envelope" aria-hidden="true" /><input type="email" placeholder="Your email" value={form.email} disabled readOnly />
            <div className={`status ${form.emailVerified ? "verified" : "unverified"}`}><span className="icon">{form.emailVerified ? "✔" : "!"}</span>{form.emailVerified ? "Verified" : "Not Verified"}</div>
          </div>
        </div>

        <div className="field-group">
          <label>Phone (optional)</label>
          <div className="field-control phone-field-control">
            <div className="phone-input-container">
              <div className="country-code">
                <span className="country-flag" aria-hidden="true">{countryFlag(selectedCountry?.iso2)}</span>
                <select value={form.countryCode} onChange={(e) => update("countryCode", e.target.value)}>
                  {allCountries.map((country: CountryTelephoneData) => (
                    <option key={country.iso2} value={`+${country.dialCode}`}>+{country.dialCode}</option>
                  ))}
                </select>
              </div>
              <div className="divider" />
              <input type="text" placeholder="Phone number" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
            </div>
            <div className={`status ${form.phoneVerified ? "verified" : "unverified"}`}><span className="icon">{form.phoneVerified ? "✔" : "!"}</span>{form.phoneVerified ? "Verified" : "Not Verified"}</div>
          </div>
        </div>

        <div className="info-actions">
          <button className="btn-save" type="button" onClick={() => onSave?.(form)}><i className="fa-solid fa-floppy-disk" /> Save Changes</button>
          <button className="btn-cancel" type="button" onClick={() => setForm(defaultValue)}>Cancel</button>
        </div>
      </form>
    </div>
  );
}

// ─── SecuritySettings ─────────────────────────────────────────────────────────

function SecuritySettings({
  defaultValue,
  onSave,
}: {
  defaultValue: SecurityInfo;
  onSave?: (payload: {
    oldPassword: string;
    password: string;
    confirmPassword: string;
    twoStepEnabled: boolean;
  }) => void;
}) {
  const [activeTab, setActiveTab] = useState<"password" | "two-step" | "activity" | "settings">("password");
  const [oldPassword,      setOldPassword]      = useState("");
  const [password,         setPassword]         = useState("");
  const [confirmPassword,  setConfirmPassword]  = useState("");
  const [showOld,          setShowOld]          = useState(false);
  const [show1,            setShow1]            = useState(false);
  const [show2,            setShow2]            = useState(false);
  const [twoStepEnabled,   setTwoStepEnabled]   = useState(false);

  // Password validation rules
  const has8      = password.length >= 8;
  const hasUpper  = /[A-Z]/.test(password);
  const hasLower  = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const EyeIcon = () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );

  const requirements = [
    { label: "Minimum 8 characters", done: has8 },
    { label: "At least 1 uppercase letter (A–Z)", done: hasUpper },
    { label: "At least 1 lowercase letter (a–z)", done: hasLower },
    { label: "At least 1 number (0–9)", done: hasNumber },
    { label: "At least 1 special character (!@#$&)", done: hasSymbol },
  ];

  const renderTwoStepPanel = () => (
    <div className="security-two-step-panel">
      <div className="security-panel-title"><span className="security-title-icon"><i className="fa-solid fa-shield-halved" /></span><div><h3>Two-Step Authentication</h3><p>Protect your account with an additional verification step.</p></div></div>
      <button type="button" className={`security-toggle ${twoStepEnabled ? "is-enabled" : ""}`} role="switch" aria-checked={twoStepEnabled} onClick={() => setTwoStepEnabled((value) => !value)}><span /></button>
    </div>
  );

  return (
    <section className="account-security-section">
      <div className="account-security-heading">
        <i className="fa-solid fa-lock" aria-hidden="true" />
        <div><h2>Security</h2><p>{defaultValue.lastChangeText}</p></div>
      </div>

      <div className="account-security-panel">
        <nav className="security-tabs" aria-label="Security settings">
          <button type="button" className={activeTab === "password" ? "active" : ""} onClick={() => setActiveTab("password")}><i className="fa-solid fa-lock" />Change Password</button>
          <button type="button" className={activeTab === "two-step" ? "active" : ""} onClick={() => setActiveTab("two-step")}><i className="fa-solid fa-shield-halved" />Two-Step Authentication (2FA)</button>
          <button type="button" className={activeTab === "activity" ? "active" : ""} onClick={() => setActiveTab("activity")}><i className="fa-solid fa-display" />Login Activity</button>
          <button type="button" className={activeTab === "settings" ? "active" : ""} onClick={() => setActiveTab("settings")}><i className="fa-solid fa-gear" />Security Settings</button>
        </nav>

        <div className="security-tab-content">
          {activeTab === "password" ? (
            <div className="security-password-layout">
              <div className="security-password-main">
                <div className="security-panel-title"><span className="security-title-icon"><i className="fa-solid fa-lock" /></span><div><h3>Change Password</h3><p>Update your password to keep your account secure.</p></div></div>
                <div className="password-settings-container">
                  <div className="input-group">
                    <label>Old Password <b>*</b></label>
                    <div className="input-wrapper"><input type={showOld ? "text" : "password"} placeholder="Old password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} /><i className="fa-solid fa-lock input-lock" /><button className="eye-btn" type="button" onClick={() => setShowOld((value) => !value)} aria-label={showOld ? "Hide old password" : "Show old password"}><EyeIcon /></button></div>
                  </div>
                  <div className="input-group">
                    <label>New Password <b>*</b></label>
                    <div className="input-wrapper"><input type={show1 ? "text" : "password"} placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} /><i className="fa-solid fa-lock input-lock" /><button className="eye-btn" type="button" onClick={() => setShow1((value) => !value)} aria-label={show1 ? "Hide new password" : "Show new password"}><EyeIcon /></button></div>
                  </div>
                  <div className="input-group">
                    <label>Confirm Password <b>*</b></label>
                    <div className="input-wrapper"><input type={show2 ? "text" : "password"} placeholder="Confirm password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /><i className="fa-solid fa-lock input-lock" /><button className="eye-btn" type="button" onClick={() => setShow2((value) => !value)} aria-label={show2 ? "Hide confirmation password" : "Show confirmation password"}><EyeIcon /></button></div>
                  </div>
                  <button className="security-save-btn" type="button" onClick={() => onSave?.({ oldPassword, password, confirmPassword, twoStepEnabled })}><i className="fa-solid fa-floppy-disk" /> Save Password</button>
                </div>
              </div>
              <aside className="password-requirements">
                <h4><i className="fa-solid fa-shield-halved" /> Password Requirements</h4>
                {requirements.map((requirement) => <div key={requirement.label} className={requirement.done ? "complete" : ""}><i className={requirement.done ? "fa-solid fa-check" : "fa-solid fa-circle"} />{requirement.label}</div>)}
              </aside>
            </div>
          ) : activeTab === "two-step" ? (
            renderTwoStepPanel()
          ) : activeTab === "activity" ? (
            <div className="security-empty-tab"><i className="fa-solid fa-clock-rotate-left" /><h3>Login Activity</h3><p>Recent login activity will appear here.</p></div>
          ) : (
            <div className="security-empty-tab"><i className="fa-solid fa-gear" /><h3>Security Settings</h3><p>Manage your account security preferences here.</p>{renderTwoStepPanel()}</div>
          )}
        </div>
      </div>

      <button type="button" className="two-step-banner" role="switch" aria-checked={twoStepEnabled} onClick={() => setTwoStepEnabled((value) => !value)}>
        <span className="two-step-banner-icon"><i className="fa-solid fa-comment-dots" /></span>
        <span className="two-step-banner-copy"><strong>Two-Step Authentication</strong><small>If you activate this check then any time you want to log in you have to confirm yourself with email or text.</small></span>
        <span className={`security-toggle ${twoStepEnabled ? "is-enabled" : ""}`}><span /></span>
      </button>
    </section>
  );
}
