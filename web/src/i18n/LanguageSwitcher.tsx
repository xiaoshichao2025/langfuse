"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/src/components/ui/button";

/**
 * Toggles UI language (en ↔ zh). Rendered in PageHeader so it appears on all container pages.
 */
export function LanguageSwitcher() {
  const { t, i18n } = useTranslation("common");
  const isZh =
    i18n.resolvedLanguage === "zh" || i18n.language.startsWith("zh");

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="h-auto px-0 py-0 font-normal"
      onClick={() => {
        void i18n.changeLanguage(isZh ? "en" : "zh");
      }}
      aria-label={t("language.label")}
    >
      {t("language.label")}: {isZh ? "English" : "中文"}
    </Button>
  );
}
