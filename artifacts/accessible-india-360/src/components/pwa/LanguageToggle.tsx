import { Languages } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/lib/language";

export default function LanguageToggle() {
  const { language, setLanguage, t } = useLanguage();
  const nextLanguage = language === "ml" ? "en" : "ml";

  return (
    <Button
      type="button"
      variant="ghost"
      className="min-h-11 gap-2 rounded-xl px-3"
      onClick={() => setLanguage(nextLanguage)}
      aria-label={`${t("Choose language")}: ${nextLanguage === "ml" ? "മലയാളം" : "English"}`}
      title={t("Choose language")}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span>{language === "ml" ? "EN" : "മലയാളം"}</span>
    </Button>
  );
}
