import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { languages, translate } from "../i18n/messages.js";

const LanguageContext = createContext(null);
const STORAGE_KEY = "nexora-language";

function getInitialLanguage() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return languages.some((item) => item.id === saved) ? saved : "en";
}

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const value = useMemo(() => {
    function setLanguage(nextLanguage) {
      setLanguageState(nextLanguage);
      localStorage.setItem(STORAGE_KEY, nextLanguage);
    }

    return {
      language,
      languages,
      setLanguage,
      t: (key, vars) => translate(language, key, vars),
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider.");
  }

  return context;
}
