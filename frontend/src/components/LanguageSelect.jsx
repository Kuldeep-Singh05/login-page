import { useLanguage } from "../context/LanguageContext.jsx";

function LanguageSelect() {
  const { language, languages, setLanguage, t } = useLanguage();

  return (
    <label className="language-select">
      <span className="language-select-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8.2" fill="none" stroke="currentColor" strokeWidth="1.7" />
          <path d="M4.2 12h15.6M12 3.8c2.2 2.4 3.3 5.2 3.3 8.2s-1.1 5.8-3.3 8.2c-2.2-2.4-3.3-5.2-3.3-8.2s1.1-5.8 3.3-8.2Z" fill="none" stroke="currentColor" strokeWidth="1.7" />
        </svg>
      </span>
      <span className="sr-only">{t("language")}</span>
      <select
        value={language}
        onChange={(event) => setLanguage(event.target.value)}
        aria-label={t("language")}
      >
        {languages.map((item) => (
          <option key={item.id} value={item.id}>
            {item.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default LanguageSelect;
