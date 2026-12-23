import { useLanguage } from "../context/LanguageContext.jsx";
import BrandName from "./BrandName.jsx";
import LanguageSelect from "./LanguageSelect.jsx";

function FeatureIcon({ children }) {
  return <span className="auth-feature-icon">{children}</span>;
}

function FeatureGlyph({ name }) {
  if (name === "mail") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="3.5" y="6" width="17" height="12" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4.5 8.2 12 13l7.5-4.8" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  if (name === "eye") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2.8 12s3.4-6.2 9.2-6.2S21.2 12 21.2 12 17.8 18.2 12 18.2 2.8 12 2.8 12Z" fill="none" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="2.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
      </svg>
    );
  }

  if (name === "lock") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="8.2" r="3" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path d="M5.5 18.2c.8-2.8 3.2-4.3 6.5-4.3s5.7 1.5 6.5 4.3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function AuthLayout({ labelledBy, variant = "login", children }) {
  const { t } = useLanguage();

  const panels = {
    login: {
      title: t("loginPanelTitle"),
      text: t("loginPanelText"),
      features: [
        { title: t("loginFeature1Title"), text: t("loginFeature1Text"), icon: "mail" },
        { title: t("loginFeature2Title"), text: t("loginFeature2Text"), icon: "eye" },
        { title: t("loginFeature3Title"), text: t("loginFeature3Text"), icon: "user" },
      ],
    },
    forgot: {
      title: t("forgotPanelTitle"),
      text: t("forgotPanelText"),
      features: [
        { title: t("forgotFeature1Title"), text: t("forgotFeature1Text"), icon: "mail" },
        { title: t("forgotFeature2Title"), text: t("forgotFeature2Text"), icon: "lock" },
        { title: t("forgotFeature3Title"), text: t("forgotFeature3Text"), icon: "user" },
      ],
    },
    register: {
      title: t("registerPanelTitle"),
      text: t("registerPanelText"),
      features: [
        { title: t("registerFeature1Title"), text: t("registerFeature1Text"), icon: "user" },
        { title: t("registerFeature2Title"), text: t("registerFeature2Text"), icon: "lock" },
        { title: t("registerFeature3Title"), text: t("registerFeature3Text"), icon: "mail" },
      ],
      footer: t("registerPanelFooter"),
    },
  };

  const panel = panels[variant] ?? panels.login;

  return (
    <main className="login-page">
      <div className={`auth-shell auth-shell-${variant}`}>
        <aside className="auth-brand">
          <div className="auth-brand-glow" aria-hidden="true" />
          <div className="auth-brand-top">
            <div className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <rect x="5" y="10" width="14" height="10" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
                <path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </div>
            <BrandName />
            <h2>{panel.title}</h2>
            <p>{panel.text}</p>
          </div>

          <div className="auth-features">
            {panel.features.map((feature) => (
              <article className="auth-feature" key={feature.title}>
                <FeatureIcon>
                  <FeatureGlyph name={feature.icon} />
                </FeatureIcon>
                <div>
                  <strong>{feature.title}</strong>
                  <p>{feature.text}</p>
                </div>
              </article>
            ))}
          </div>

          {panel.footer ? <p className="auth-brand-footer">{panel.footer}</p> : null}
        </aside>

        <section className="login-card" aria-labelledby={labelledBy}>
          <div className="auth-card-top">
            <LanguageSelect />
          </div>
          {children}
        </section>
      </div>
    </main>
  );
}

export default AuthLayout;
