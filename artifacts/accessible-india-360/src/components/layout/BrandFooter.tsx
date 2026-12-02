import { Link } from "wouter";
import { useLanguage } from "@/lib/language";

const prajaahitaLogoUrl = `${import.meta.env.BASE_URL}prajaahita-logo.png`;

export default function BrandFooter({ mobileNavSpacer = false }: { mobileNavSpacer?: boolean }) {
  const { t } = useLanguage();
  return (
    <footer className={`mt-auto border-t border-border/50 bg-white py-6 ${mobileNavSpacer ? "pb-[calc(6rem+env(safe-area-inset-bottom))] md:pb-6" : ""}`}>
      <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
        <Link
          href="/"
          className="flex items-center rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="Prajaahita Foundation"
        >
          <img
            src={prajaahitaLogoUrl}
            alt="Prajaahita Foundation"
            className="h-10 w-auto max-w-[190px] object-contain"
            data-testid="img-prajaahita-footer-logo"
          />
        </Link>
        <div className="text-center md:text-right">
          <p className="text-sm font-semibold text-foreground">Namaku Chalikkam</p>
          <p className="text-xs text-muted-foreground">{t("Let’s Move On")} · {t("Build for Inclusion")}</p>
        </div>
      </div>
    </footer>
  );
}
