import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import commonEn from "@/src/locales/en/common.json";
import commonZh from "@/src/locales/zh/common.json";

/** localStorage key for persisted UI language (en | zh) */
export const I18N_STORAGE_KEY = "langfuse-i18next-lng";

void i18n.use(initReactI18next).init({
  resources: {
    en: { common: commonEn },
    zh: { common: commonZh },
  },
  lng: "en",
  fallbackLng: "en",
  supportedLngs: ["en", "zh"],
  defaultNS: "common",
  ns: ["common"],
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

if (typeof window !== "undefined") {
  i18n.on("languageChanged", (lng) => {
    try {
      window.localStorage.setItem(I18N_STORAGE_KEY, lng);
    } catch {
      // ignore quota / private mode
    }
  });
}

/** Call once on the client after mount to apply language from localStorage (SSR stays en). */
export function syncI18nLanguageFromStorage(): void {
  if (typeof window === "undefined") return;
  try {
    const stored = window.localStorage.getItem(I18N_STORAGE_KEY);
    if ((stored === "zh" || stored === "en") && i18n.language !== stored) {
      void i18n.changeLanguage(stored);
    }
  } catch {
    // ignore
  }
}

export default i18n;
