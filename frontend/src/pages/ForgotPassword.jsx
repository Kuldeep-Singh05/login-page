import { useState } from "react";
import {
  clearOtpChallenge,
  findAccountForReset,
  resetPassword,
  sendPasswordOtp,
  verifyPasswordOtp,
} from "../api/auth.js";
import AuthLayout from "../components/AuthLayout.jsx";
import BrandName from "../components/BrandName.jsx";
import PasswordToggle from "../components/PasswordToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import "./Login.css";

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  return /^[6-9]\d{9}$/.test(value.replace(/\D/g, ""));
}

function ForgotPassword({ onGoLogin }) {
  const { t } = useLanguage();
  const [step, setStep] = useState("account");
  const [identifier, setIdentifier] = useState("");
  const [account, setAccount] = useState(null);
  const [channel, setChannel] = useState("email");
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [maskedDestination, setMaskedDestination] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  function clearMessages() {
    setErrors({});
    setStatus({ type: "", message: "" });
  }

  async function handleFindAccount(event) {
    event.preventDefault();
    const value = identifier.trim();
    const nextErrors = {};

    if (!value) {
      nextErrors.identifier = t("identifierRequired");
    } else if (!isValidEmail(value) && !isValidPhone(value)) {
      nextErrors.identifier = t("identifierInvalid");
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await findAccountForReset(value);
      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        return;
      }

      setAccount(result.account);
      setChannel(result.account.phone ? "phone" : "email");
      setStep("channel");
    } catch {
      setStatus({ type: "error", message: t("findAccountFailed") });
    } finally {
      setLoading(false);
    }
  }

  async function handleSendOtp(event) {
    event.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await sendPasswordOtp({ identifier: identifier.trim(), channel });
      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        return;
      }

      setDemoOtp(result.demoOtp || "");
      setPreviewUrl(result.previewUrl || "");
      setMaskedDestination(result.maskedDestination);
      setOtp("");
      setStep("otp");
      setStatus({ type: "success", message: result.message });
    } catch {
      setStatus({ type: "error", message: t("sendOtpFailed") });
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!otp.trim()) {
      nextErrors.otp = t("otpRequired");
    } else if (!/^\d{6}$/.test(otp.trim())) {
      nextErrors.otp = t("otpInvalid");
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await verifyPasswordOtp({ otp });
      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        return;
      }

      setStep("password");
      setStatus({ type: "success", message: result.message });
    } catch {
      setStatus({ type: "error", message: t("verifyOtpFailed") });
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(event) {
    event.preventDefault();
    const nextErrors = {};

    if (!password) {
      nextErrors.password = t("newPasswordRequired");
    } else if (password.length < 6) {
      nextErrors.password = t("passwordMin");
    }

    if (!confirmPassword) {
      nextErrors.confirmPassword = t("confirmNewPasswordRequired");
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = t("passwordsMismatch");
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await resetPassword({ password });
      setStatus({
        type: result.ok ? "success" : "error",
        message: result.message,
      });

      if (result.ok) {
        setStep("done");
        setPassword("");
        setConfirmPassword("");
        setOtp("");
        setDemoOtp("");
        setPreviewUrl("");
      }
    } catch {
      setStatus({ type: "error", message: t("resetFailed") });
    } finally {
      setLoading(false);
    }
  }

  function handleBack() {
    clearMessages();
    if (step === "channel") {
      setAccount(null);
      setStep("account");
      return;
    }
    if (step === "otp") {
      clearOtpChallenge();
      setDemoOtp("");
      setPreviewUrl("");
      setOtp("");
      setStep("channel");
      return;
    }
    if (step === "password") {
      setStep("otp");
    }
  }

  const titles = {
    account: t("forgotTitle"),
    channel: t("chooseOtp"),
    otp: t("enterOtp"),
    password: t("setNewPassword"),
    done: t("passwordUpdated"),
  };

  const subtitles = {
    account: t("forgotSubtitle"),
    channel: t("chooseOtpSubtitle"),
    otp: t("enterOtpSubtitle", { destination: maskedDestination }),
    password: t("setNewPasswordSubtitle"),
    done: t("passwordUpdatedSubtitle"),
  };

  return (
    <AuthLayout labelledBy="forgot-title" variant="forgot">
      <div className="brand-mark mobile-only" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <BrandName />
      <h1 id="forgot-title">{titles[step]}</h1>
      <p className="login-subtitle">{subtitles[step]}</p>

      {step === "account" ? (
        <form className="login-form" onSubmit={handleFindAccount} noValidate>
          <div className="field">
            <label htmlFor="forgot-identifier">{t("emailOrPhone")}</label>
            <input
              id="forgot-identifier"
              type="text"
              autoComplete="username"
              placeholder={t("emailOrPhonePlaceholder")}
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                clearMessages();
              }}
              aria-invalid={Boolean(errors.identifier)}
            />
            {errors.identifier ? <small className="field-error">{errors.identifier}</small> : null}
          </div>

          {status.message ? (
            <p className={`form-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? t("checkingAccount") : t("continue")}
          </button>
        </form>
      ) : null}

      {step === "channel" && account ? (
        <form className="login-form" onSubmit={handleSendOtp} noValidate>
          <div className="otp-options" role="radiogroup" aria-label={t("chooseOtp")}>
            <label className={`otp-option ${channel === "email" ? "selected" : ""}`}>
              <input
                type="radio"
                name="otp-channel"
                value="email"
                checked={channel === "email"}
                onChange={() => setChannel("email")}
              />
              <span>
                <strong>{t("sendOtpEmail")}</strong>
                <small>{account.maskedEmail}</small>
              </span>
            </label>

            {account.phone ? (
              <label className={`otp-option ${channel === "phone" ? "selected" : ""}`}>
                <input
                  type="radio"
                  name="otp-channel"
                  value="phone"
                  checked={channel === "phone"}
                  onChange={() => setChannel("phone")}
                />
                <span>
                  <strong>{t("sendOtpPhone")}</strong>
                  <small>{account.maskedPhone}</small>
                </span>
              </label>
            ) : null}
          </div>

          {status.message ? (
            <p className={`form-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? t("sendingOtp") : t("sendOtp")}
          </button>
          <button type="button" className="text-link back-link" onClick={handleBack}>
            {t("back")}
          </button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className="login-form" onSubmit={handleVerifyOtp} noValidate>
          <div className="field">
            <label htmlFor="forgot-otp">{t("otpLabel")}</label>
            <input
              id="forgot-otp"
              className="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t("otpPlaceholder")}
              maxLength={6}
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                clearMessages();
              }}
              aria-invalid={Boolean(errors.otp)}
            />
            {errors.otp ? <small className="field-error">{errors.otp}</small> : null}
          </div>

          {previewUrl ? (
            <div className="demo-note">
              <span>{t("otpEmail")}</span>
              <a href={previewUrl} target="_blank" rel="noreferrer">
                {t("openOtpEmail")}
              </a>
              <small>{t("otpInboxNote")}</small>
            </div>
          ) : null}

          {demoOtp ? (
            <div className="demo-note">
              <span>{t("demoOtp")}</span>
              <div className="demo-chips">
                <code>{demoOtp}</code>
              </div>
              <small>{t("demoOtpNote")}</small>
            </div>
          ) : null}

          {status.message ? (
            <p className={`form-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? t("verifyingOtp") : t("verifyOtp")}
          </button>
          <button
            type="button"
            className="text-link back-link"
            onClick={handleSendOtp}
            disabled={loading}
          >
            {t("resendOtp")}
          </button>
          <button type="button" className="text-link back-link" onClick={handleBack}>
            {t("back")}
          </button>
        </form>
      ) : null}

      {step === "password" ? (
        <form className="login-form" onSubmit={handleResetPassword} noValidate>
          <div className="field">
            <label htmlFor="forgot-password">{t("newPassword")}</label>
            <div className="password-field">
              <input
                id="forgot-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={t("createPassword")}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearMessages();
                }}
                aria-invalid={Boolean(errors.password)}
              />
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
              />
            </div>
            {errors.password ? <small className="field-error">{errors.password}</small> : null}
          </div>

          <div className="field">
            <label htmlFor="forgot-confirm-password">{t("confirmNewPassword")}</label>
            <div className="password-field">
              <input
                id="forgot-confirm-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder={t("confirmPasswordPlaceholder")}
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value);
                  clearMessages();
                }}
                aria-invalid={Boolean(errors.confirmPassword)}
              />
              <PasswordToggle
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
              />
            </div>
            {errors.confirmPassword ? (
              <small className="field-error">{errors.confirmPassword}</small>
            ) : null}
          </div>

          {status.message ? (
            <p className={`form-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? t("updatingPassword") : t("resetPassword")}
          </button>
        </form>
      ) : null}

      {step === "done" ? (
        <p className="form-status success" role="status">
          {status.message}
        </p>
      ) : null}

      <p className="login-help">
        {t("rememberedPassword")}{" "}
        <button type="button" className="text-link" onClick={onGoLogin}>
          {t("signIn")}
        </button>
      </p>
    </AuthLayout>
  );
}

export default ForgotPassword;
