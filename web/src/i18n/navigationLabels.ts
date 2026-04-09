import { type TFunction } from "i18next";

export const getTranslatedNavigationLabel = (
  label: string,
  t: TFunction<"common">,
) => {
  const labelMap: Record<string, string> = {
    "Go to...": t("sidebar.goTo"),
    Organizations: t("sidebar.organizations"),
    Projects: t("commandMenu.projects"),
    "Account Settings": t("userMenu.accountSettings"),
    Settings: t("nav.settings"),
    Home: t("nav.home"),
    Dashboards: t("commandMenu.dashboards"),
    "Book a call": t("sidebar.bookACall"),
    Support: t("sidebar.support"),
    "Preview (fast)": t("sidebar.fastPreview"),
  };

  return labelMap[label] ?? label;
};
