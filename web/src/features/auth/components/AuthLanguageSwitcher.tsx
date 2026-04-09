import { useTranslation } from "react-i18next";
import { Button } from "@/src/components/ui/button";

export function AuthLanguageSwitcher() {
  const { i18n } = useTranslation("common");
  const isZh =
    i18n.resolvedLanguage === "zh" || i18n.language.startsWith("zh");

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => {
        void i18n.changeLanguage(isZh ? "en" : "zh");
      }}
      aria-label="Switch language"
    >
      {isZh ? "EN" : "中文"}
    </Button>
  );
}

