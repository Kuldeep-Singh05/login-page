import { useEffect, useState } from "react";
import { getGoogleConfig, loginUser, loginWithGoogle } from "../api/auth.js";
import AuthLayout from "../components/AuthLayout.jsx";
import BrandName from "../components/BrandName.jsx";
import PasswordToggle from "../components/PasswordToggle.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import "./Login.css";

const initialForm = {
  identifier: "",
  password: "",
};

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value) {
  return /^[6-9]\d{9}$/.test(value.replace(/\D/g, ""));
}

function loadGoogleScript() {
  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const existing = document.querySelector("script[data-google-identity]");
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Google script failed")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.dataset.googleIdentity = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Google script failed"));
    document.head.appendChild(script);
  });
}

function Login({ onGoRegister, onGoForgot, onLogin }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleClientId, setGoogleClientId] = useState("");

  useEffect(() => {
    let cancelled = false;

    getGoogleConfig().then((result) => {
      if (!cancelled && result.ok && result.clientId) {
        setGoogleClientId(result.clientId);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setStatus({ type: "", message: "" });
  }

  function validate() {
    const nextErrors = {};
    const identifier = form.identifier.trim();

    if (!identifier) {
      nextErrors.identifier = t("identifierRequired");
    } else if (!isValidEmail(identifier) && !isValidPhone(identifier)) {
      nextErrors.identifier = t("identifierInvalid");
    }

    if (!form.password) {
      nextErrors.password = t("passwordRequired");
    } else if (form.password.length < 6) {
      nextErrors.password = t("passwordMin");
    }

    return nextErrors;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const nextErrors = validate();
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      setStatus({ type: "error", message: t("fixFields") });
      return;
    }

    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const result = await loginUser({
        identifier: form.identifier.trim(),
        password: form.password,
      });

      if (result.ok) {
        onLogin(result.user);
        return;
      }

      setStatus({
        type: "error",
        message: result.message,
      });
    } catch {
      setStatus({
        type: "error",
        message: t("loginFailed"),
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setGoogleLoading(true);
    setStatus({ type: "", message: "" });

    try {
      if (!googleClientId) {
        setStatus({
          type: "error",
          message: t("googleNotConfigured"),
        });
        return;
      }

      await loadGoogleScript();

      const accessToken = await new Promise((resolve, reject) => {
        const client = window.google.accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: "openid email profile",
          callback: (response) => {
            if (response?.access_token) {
              resolve(response.access_token);
              return;
            }
            reject(new Error(t("googleCancelled")));
          },
          error_callback: () => reject(new Error(t("googleCancelled"))),
        });

        client.requestAccessToken();
      });

      const result = await loginWithGoogle({ accessToken });
      if (result.ok) {
        onLogin(result.user);
        return;
      }

      setStatus({ type: "error", message: result.message });
    } catch (error) {
      setStatus({
        type: "error",
        message: error?.message || t("googleFailed"),
      });
    } finally {
      setGoogleLoading(false);
    }
  }

  return (
    <AuthLayout labelledBy="login-title" variant="login">
      <div className="brand-mark mobile-only" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <BrandName />
      <h1 id="login-title">{t("welcomeBack")}</h1>
      <p className="login-subtitle">{t("loginSubtitle")}</p>

      <form className="login-form" onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="identifier">{t("emailOrPhone")}</label>
          <input
            id="identifier"
            type="text"
            name="identifier"
            autoComplete="username"
            placeholder={t("emailOrPhonePlaceholder")}
            value={form.identifier}
            onChange={handleChange}
            aria-invalid={Boolean(errors.identifier)}
          />
          {errors.identifier ? <small className="field-error">{errors.identifier}</small> : null}
        </div>

        <div className="field">
          <label htmlFor="password">{t("password")}</label>
          <div className="password-field">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder={t("passwordPlaceholder")}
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

        <div className="forgot-row">
          <button type="button" className="text-link" onClick={onGoForgot}>
            {t("forgotPassword")}
          </button>
        </div>

        {status.message ? (
          <p className={`form-status ${status.type}`} role="status">
            {status.message}
          </p>
        ) : null}

        <button className="login-btn" type="submit" disabled={loading || googleLoading}>
          {loading ? t("signingIn") : t("login")}
        </button>
      </form>

      <div className="auth-divider" role="separator">
        <span>{t("orLoginWith")}</span>
      </div>

      <button
        className="google-btn"
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading || googleLoading}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M12 10.2v3.6h5.1c-.2 1.2-1.5 3.6-5.1 3.6-3.1 0-5.6-2.5-5.6-5.6S8.9 6.2 12 6.2c1.8 0 2.9.7 3.6 1.4l2.4-2.4C16.7 3.9 14.6 3 12 3 7 3 3 7 3 12s4 9 9 9c5.2 0 8.6-3.6 8.6-8.7 0-.6-.1-1-.2-1.5H12z"
          />
          <path
            fill="#34A853"
            d="M6.4 14.3 5.5 15l-2.3 1.8C4.7 19.6 8.1 21 12 21c2.6 0 4.7-.8 6.3-2.3l-3-2.3c-.8.6-1.9 1-3.3 1-2.5 0-4.6-1.7-5.4-4z"
          />
          <path
            fill="#4A90E2"
            d="M3.2 7.2C2.4 8.6 2 10.2 2 12s.4 3.4 1.2 4.8l3.2-2.5C6.1 13.6 6 12.8 6 12s.1-1.6.4-2.3L3.2 7.2z"
          />
          <path
            fill="#FBBC05"
            d="M12 6.2c1.8 0 2.9.7 3.6 1.4l2.4-2.4C16.7 3.9 14.6 3 12 3 8.1 3 4.7 4.4 3.2 7.2l3.2 2.5C7.4 7.9 9.5 6.2 12 6.2z"
          />
        </svg>
        {googleLoading ? t("connectingGoogle") : t("google")}
      </button>

      <p className="login-help">
        {t("newHere")}{" "}
        <button type="button" className="text-link" onClick={onGoRegister}>
          {t("signUp")}
        </button>
      </p>
    </AuthLayout>
  );
}

export default Login;
