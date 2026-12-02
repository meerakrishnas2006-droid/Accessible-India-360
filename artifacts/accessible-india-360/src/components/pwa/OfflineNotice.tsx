import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useLanguage } from "@/lib/language";

export default function OfflineNotice() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);
  const { t } = useLanguage();

  useEffect(() => {
    const updateStatus = () => setIsOnline(navigator.onLine);
    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);
    return () => {
      window.removeEventListener("online", updateStatus);
      window.removeEventListener("offline", updateStatus);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="mb-4 flex items-start gap-3 rounded-xl border border-amber-800/30 bg-amber-50 px-4 py-3 text-amber-950"
      role="status"
      aria-live="polite"
      data-testid="offline-notice"
    >
      <WifiOff className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">{t("You’re offline")}</p>
        <p className="text-sm leading-relaxed">
          {t("The app shell is available. Maps, reports, sign-in, and verification need an internet connection.")}
        </p>
      </div>
    </div>
  );
}
