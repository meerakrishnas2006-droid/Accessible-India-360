import { useEffect, useState } from "react";
import { Download, Share } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/lib/language";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
}

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export default function InstallAppButton() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(isStandalone);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [iosDevice, setIosDevice] = useState(false);
  const { t } = useLanguage();

  useEffect(() => {
    setIosDevice(isIos());
    const handlePrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setIsInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", handlePrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handlePrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  if (isInstalled || (!promptEvent && !iosDevice)) return null;

  const install = async () => {
    if (!promptEvent) {
      setInstructionsOpen(true);
      return;
    }
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === "accepted") setIsInstalled(true);
    } catch {
      setInstructionsOpen(true);
    } finally {
      setPromptEvent(null);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 gap-2 rounded-xl"
        onClick={() => void install()}
        aria-label={t("Install app")}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{t("Install app")}</span>
      </Button>
      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Install app")}</DialogTitle>
            <DialogDescription>
              {iosDevice
                ? t("In Safari, tap Share, then choose “Add to Home Screen” and confirm.")
                : t("Use your browser menu and choose “Install app” or “Add to Home Screen”.")}
            </DialogDescription>
          </DialogHeader>
          {iosDevice ? (
            <div className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
              <Share className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t("Safari Share → Add to Home Screen")}</span>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
