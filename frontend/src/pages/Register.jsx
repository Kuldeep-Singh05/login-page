import { useState } from "react";
import {
  clearRegisterOtpChallenge,
  completeRegisterAfterOtp,
  sendRegisterOtp,
  verifyRegisterOtp,
} from "../api/auth.js";
import AuthLayout from "../components/AuthLayout.jsx";
import BrandName from "../components/BrandName.jsx";
import PasswordToggle from "../components/PasswordToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import "./Login.css";

const initialForm = {
  firstName: "",
  middleName: "",
  lastName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",
};

function isValidName(value) {
  return /^[A-Za-z][A-Za-z .'-]*$/.test(value);
}

function Register({ onGoLogin }) {
  const { t } = useLanguage();
  const [step, setStep] = useState("details");
  const [form, setForm] = useState(initialForm);
  const [otp, setOtp] = useState("");
  const [demoOtp, setDemoOtp] = useState("");
  const [previewUrl, setPreviewUrl] = useState("");
  const [maskedPhone, setMaskedPhone] = useState("");
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValue = name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value;
    setForm((current) => ({ ...current, [name]: nextValue }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setStatus({ type: "", message: "" });
  }

  function validateName(value, label, required) {
    const trimmed = value.trim();

    if (!trimmed) {
      return required ? t("nameRequired", { label }) : "";
    }

    if (trimmed.length < 2) {
      return t("nameMin", { label });
    }

    if (!isValidName(trimmed)) {
      return t("nameLetters", { label });
    }

    return "";
  }

  function validateDetails() {
    const nextErrors = {};

    const firstNameError = validateName(form.firstName, t("firstName"), true);
    if (firstNameError) {
      nextErrors.firstName = firstNameError;
    }

    const middleNameError = validateName(form.middleName, t("middleName"), false);
    if (middleNameError) {
      nextErrors.middleName = middleNameError;
    }

    const lastNameError = validateName(form.lastName, t("lastName"), true);
    if (lastNameError) {
      nextErrors.lastName = lastNameError;
    }

    if (!form.email.trim()) {
      nextErrors.email = t("emailRequired");
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      nextErrors.email = t("emailInvalid");
    }

    if (!form.phone) {
      nextErrors.phone = t("phoneRequired");
    } else if (!/^[6-9]\d{9}$/.test(form.phone)) {
      nextErrors.phone = t("phoneInvalid");
    }

    return nextErrors;
  }

  function validatePassword() {
    const nextErrors = {};

    if (!form.password) {
      nextErrors.password = t("passwordRequired");
    } else if (form.password.length < 6) {
      nextErrors.password = t("passwordMin");
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = t("confirmPasswordRequired");
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = t("passwordsMismatch");
    }

    return nextErrors;
  }

  async function requestOtp() {
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await sendRegisterOtp({
        email: form.email.trim(),
        phone: form.phone,
      });

      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        return false;
      }

      setDemoOtp(result.demoOtp || "");
      setPreviewUrl(result.previewUrl || "");
      setMaskedPhone(result.maskedDestination || result.maskedPhone);
      setOtp("");
      setStep("otp");
      setStatus({ type: "success", message: result.message });
      return true;
    } catch {
      setStatus({
        type: "error",
        message: t("sendOtpFailed"),
      });
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitDetails(event) {
    event.preventDefault();

    const nextErrors = validateDetails();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    await requestOtp();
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
      const result = await verifyRegisterOtp({
        otp,
        email: form.email.trim(),
        phone: form.phone,
      });

      if (!result.ok) {
        setStatus({ type: "error", message: result.message });
        return;
      }

      setOtp("");
      setStep("password");
      setStatus({ type: "success", message: result.message });
    } catch {
      setStatus({
        type: "error",
        message: t("verifyOtpFailed"),
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateAccount(event) {
    event.preventDefault();

    const nextErrors = validatePassword();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await completeRegisterAfterOtp({
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
      });

      setStatus({
        type: result.ok ? "success" : "error",
        message: result.message,
      });

      if (result.ok) {
        setForm(initialForm);
        setOtp("");
        setDemoOtp("");
        setPreviewUrl("");
        setMaskedPhone("");
        setStep("done");
      } else if (
        result.message.includes("OTP") ||
        result.message.includes("request a new")
      ) {
        setStep("otp");
      }
    } catch {
      setStatus({
        type: "error",
        message: t("registerFailed"),
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    await requestOtp();
  }

  function handleBackToDetails() {
    clearRegisterOtpChallenge();
    setOtp("");
    setDemoOtp("");
    setPreviewUrl("");
    setMaskedPhone("");
    setForm((current) => ({ ...current, password: "", confirmPassword: "" }));
    setErrors({});
    setStatus({ type: "", message: "" });
    setStep("details");
  }

  function handleBackToOtp() {
    setForm((current) => ({ ...current, password: "", confirmPassword: "" }));
    setOtp("");
    setErrors({});
    setStatus({ type: "", message: "" });
    setStep("otp");
  }

  function handleGoLogin() {
    clearRegisterOtpChallenge();
    onGoLogin();
  }

  const titles = {
    details: t("createAccount"),
    otp: t("verifyOtp"),
    password: t("setPassword"),
    done: t("accountCreated"),
  };

  const subtitles = {
    details: t("registerSubtitle"),
    otp: t("enterOtpSubtitle", { destination: maskedPhone }),
    password: t("passwordVerified"),
    done: t("accountReady"),
  };

  return (
    <AuthLayout labelledBy="register-title" variant="register">
      <div className="brand-mark mobile-only" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <BrandName />
      <h1 id="register-title">{titles[step]}</h1>
      <p className="login-subtitle">{subtitles[step]}</p>

      {step === "details" ? (
        <form className="login-form" onSubmit={handleSubmitDetails} noValidate>
          <div className="name-fields">
            <div className="field">
              <label htmlFor="register-first-name">{t("firstName")}</label>
              <input
                id="register-first-name"
                type="text"
                name="firstName"
                autoComplete="given-name"
                placeholder={t("firstName")}
                value={form.firstName}
                onChange={handleChange}
                aria-invalid={Boolean(errors.firstName)}
              />
              {errors.firstName ? <small className="field-error">{errors.firstName}</small> : null}
            </div>

            <div className="field">
              <label htmlFor="register-middle-name">
                {t("middleName")} <span>({t("optional")})</span>
              </label>
              <input
                id="register-middle-name"
                type="text"
                name="middleName"
                autoComplete="additional-name"
                placeholder={t("middleName")}
                value={form.middleName}
                onChange={handleChange}
                aria-invalid={Boolean(errors.middleName)}
              />
              {errors.middleName ? <small className="field-error">{errors.middleName}</small> : null}
            </div>

            <div className="field name-last">
              <label htmlFor="register-last-name">{t("lastName")}</label>
              <input
                id="register-last-name"
                type="text"
                name="lastName"
                autoComplete="family-name"
                placeholder={t("lastName")}
                value={form.lastName}
                onChange={handleChange}
                aria-invalid={Boolean(errors.lastName)}
              />
              {errors.lastName ? <small className="field-error">{errors.lastName}</small> : null}
            </div>
          </div>

          <div className="field">
            <label htmlFor="register-email">{t("email")}</label>
            <input
              id="register-email"
              type="email"
              name="email"
              autoComplete="email"
              placeholder={t("emailPlaceholder")}
              value={form.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
            />
            {errors.email ? <small className="field-error">{errors.email}</small> : null}
          </div>

          <div className="field">
            <label htmlFor="register-phone">{t("phone")}</label>
            <input
              id="register-phone"
              type="tel"
              name="phone"
              inputMode="numeric"
              autoComplete="tel"
              placeholder={t("phonePlaceholder")}
              value={form.phone}
              onChange={handleChange}
              aria-invalid={Boolean(errors.phone)}
            />
            {errors.phone ? <small className="field-error">{errors.phone}</small> : null}
          </div>

          {status.message ? (
            <p className={`form-status ${status.type}`} role="status">
              {status.message}
            </p>
          ) : null}

          <button className="login-btn" type="submit" disabled={loading}>
            {loading ? t("sendingOtp") : t("sendOtp")}
          </button>
        </form>
      ) : null}

      {step === "otp" ? (
        <form className="login-form" onSubmit={handleVerifyOtp} noValidate>
          <div className="field">
            <label htmlFor="register-otp">{t("otpLabel")}</label>
            <input
              id="register-otp"
              className="otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder={t("otpPlaceholder")}
              maxLength={6}
              value={otp}
              onChange={(event) => {
                setOtp(event.target.value.replace(/\D/g, "").slice(0, 6));
                setErrors((current) => ({ ...current, otp: "" }));
                setStatus({ type: "", message: "" });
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
            onClick={handleResendOtp}
            disabled={loading}
          >
            {t("resendOtp")}
          </button>
          <button type="button" className="text-link back-link" onClick={handleBackToDetails}>
            {t("back")}
          </button>
        </form>
      ) : null}

      {step === "password" ? (
        <form className="login-form" onSubmit={handleCreateAccount} noValidate>
          <div className="field">
            <label htmlFor="register-password">{t("password")}</label>
            <div className="password-field">
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                name="password"
                autoComplete="new-password"
                placeholder={t("createPassword")}
                value={form.password}
                onChange={handleChange}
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
            <label htmlFor="register-confirm-password">{t("confirmPassword")}</label>
            <div className="password-field">
              <input
                id="register-confirm-password"
                type={showPassword ? "text" : "password"}
                name="confirmPassword"
                autoComplete="new-password"
                placeholder={t("confirmPasswordPlaceholder")}
                value={form.confirmPassword}
                onChange={handleChange}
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
            {loading ? t("creatingAccount") : t("createAccountBtn")}
          </button>
          <button type="button" className="text-link back-link" onClick={handleBackToOtp}>
            {t("back")}
          </button>
        </form>
      ) : null}

      {step === "done" ? (
        <p className="form-status success" role="status">
          {status.message}
        </p>
      ) : null}

      <p className="login-help">
        {t("alreadyHaveAccount")}{" "}
        <button type="button" className="text-link" onClick={handleGoLogin}>
          {t("signIn")}
        </button>
      </p>
    </AuthLayout>
  );
}

export default Register;
