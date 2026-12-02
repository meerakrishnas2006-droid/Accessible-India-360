import { Bell, BellOff, BellRing, ShieldCheck } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { useEffect, useState } from "react";
import {
  getGetMyPushSubscriptionQueryKey,
  useDeletePushSubscription,
  useGetMyPushSubscription,
  useGetPushNotificationConfig,
  useSavePushSubscription,
  useSendPushNotificationTest,
} from "@workspace/api-client-react";
import { useUser } from "@clerk/react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/lib/language";

function isPushSupported() {
  if (typeof window === "undefined" || !window.isSecureContext) return false;
  const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isInstalled = window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return (!isIos || isInstalled) &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
}

async function getPwaRegistration() {
  const registration = await navigator.serviceWorker.getRegistration(
    import.meta.env.BASE_URL,
  );
  if (!registration) {
    throw new Error("Reopen the app while online, then try enabling notifications again.");
  }
  return registration;
}

export default function NotificationsPage() {
  const { isSignedIn } = useUser();
  const { t } = useLanguage();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const config = useGetPushNotificationConfig();
  const subscriptionStatus = useGetMyPushSubscription({
    query: {
      enabled: Boolean(isSignedIn),
      queryKey: getGetMyPushSubscriptionQueryKey(),
    },
  });
  const saveSubscription = useSavePushSubscription();
  const deleteSubscription = useDeletePushSubscription();
  const sendTest = useSendPushNotificationTest();
  const supported = isPushSupported();
  const [hasLocalSubscription, setHasLocalSubscription] = useState<boolean | null>(null);
  const subscribed = Boolean(subscriptionStatus.data?.subscribed && hasLocalSubscription);
  const anotherDeviceSubscribed = Boolean(
    subscriptionStatus.data?.subscribed && hasLocalSubscription === false,
  );

  useEffect(() => {
    if (!supported) {
      setHasLocalSubscription(false);
      return;
    }
    let active = true;
    void navigator.serviceWorker
      .getRegistration(import.meta.env.BASE_URL)
      .then((registration) => registration?.pushManager.getSubscription() ?? null)
      .then((subscription) => {
        if (active) setHasLocalSubscription(Boolean(subscription));
      })
      .catch(() => {
        if (active) setHasLocalSubscription(false);
      });
    return () => {
      active = false;
    };
  }, [supported]);

  const subscribe = async () => {
    if (!supported || !config.data?.enabled || !config.data.publicKey) return;
    if (Notification.permission === "denied") {
      toast({
        variant: "destructive",
        title: t("Notifications are blocked"),
        description: t("Allow notifications in your browser settings, then try again."),
      });
      return;
    }

    let createdHere = false;
    let browserSubscription: PushSubscription | null = null;
    try {
      const permission = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
      if (permission !== "granted") {
        toast({
          title: t("Notification permission was not granted"),
          description: t("You can enable notifications later in your browser settings."),
        });
        return;
      }

      const registration = await getPwaRegistration();
      browserSubscription = await registration.pushManager.getSubscription();
      if (!browserSubscription) {
        browserSubscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: decodeBase64Url(config.data.publicKey),
        });
        createdHere = true;
      }

      const payload = browserSubscription.toJSON();
      if (!payload.endpoint || !payload.keys?.p256dh || !payload.keys.auth) {
        throw new Error("The browser did not return a complete push subscription.");
      }

      await saveSubscription.mutateAsync({
        data: {
          endpoint: payload.endpoint,
          keys: {
            p256dh: payload.keys.p256dh,
            auth: payload.keys.auth,
          },
        },
      });
      await queryClient.invalidateQueries({
        queryKey: getGetMyPushSubscriptionQueryKey(),
      });
      setHasLocalSubscription(true);
      toast({
        title: t("Notifications enabled"),
        description: t("This device is now subscribed to Namaku Chalikkam notifications."),
      });
    } catch (error) {
      if (createdHere) await browserSubscription?.unsubscribe().catch(() => false);
      toast({
        variant: "destructive",
        title: t("Could not enable notifications"),
        description: error instanceof Error ? error.message : t("Please try again later."),
      });
    }
  };

  const unsubscribe = async () => {
    try {
      const registration = await getPwaRegistration();
      const browserSubscription = await registration.pushManager.getSubscription();
      if (browserSubscription) {
        await deleteSubscription.mutateAsync({
          data: { endpoint: browserSubscription.endpoint },
        });
        await browserSubscription.unsubscribe();
      }
      await queryClient.invalidateQueries({
        queryKey: getGetMyPushSubscriptionQueryKey(),
      });
      setHasLocalSubscription(false);
      toast({
        title: t("Notifications disabled"),
        description: t("This device will no longer receive push notifications."),
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: t("Could not disable notifications"),
        description: error instanceof Error ? error.message : t("Please try again later."),
      });
    }
  };

  const sendTestNotification = async () => {
    try {
      const result = await sendTest.mutateAsync();
      toast({
        title: result.sent > 0 ? t("Test notification sent") : t("No active device found"),
        description: result.sent > 0
          ? t("Check your device notifications.")
          : t("Enable notifications on this device first."),
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: t("Test notification failed"),
        description: error instanceof Error ? error.message : t("Please try again later."),
      });
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-12">
      <header className="space-y-2">
        <h1 className="text-3xl font-display font-bold text-foreground">{t("Notification settings")}</h1>
        <p className="max-w-2xl text-muted-foreground">
          {t("Choose whether Namaku Chalikkam can send notifications to this device. You can change this at any time.")}
        </p>
      </header>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-primary" aria-hidden="true" />
            {t("Push notifications")}
          </CardTitle>
          <CardDescription>
            {t("Notifications are optional and require your browser permission.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!isSignedIn ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">{t("Sign in to manage notifications for your account.")}</p>
              <Button asChild className="min-h-11">
                <Link href="/sign-in">{t("Log in")}</Link>
              </Button>
            </div>
          ) : !supported ? (
            <div className="flex items-start gap-3 rounded-xl border p-4" role="status">
              <BellOff className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div>
                <p className="font-semibold">{t("Push notifications are not supported here")}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("Use a supported browser on a secure connection. On iPhone or iPad, install the app from Safari before enabling notifications.")}
                </p>
              </div>
            </div>
          ) : config.isLoading ? (
            <p className="text-sm text-muted-foreground" role="status">{t("Checking notification availability…")}</p>
          ) : !config.data?.enabled ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-800/30 bg-amber-50 p-4 text-amber-950" role="status">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">{t("Push delivery is not configured yet")}</p>
                <p className="mt-1 text-sm">
                  {t("The website and installation work without this setup. A project administrator must configure server-side VAPID notification keys before devices can subscribe.")}
                </p>
                <p className="mt-2 text-xs font-medium">
                  {t("Required server-side Replit Secrets")}: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
                </p>
              </div>
            </div>
          ) : subscriptionStatus.isLoading || hasLocalSubscription === null ? (
            <p className="text-sm text-muted-foreground" role="status">{t("Checking this device…")}</p>
          ) : anotherDeviceSubscribed ? (
            <div className="space-y-3">
              <p className="rounded-xl border p-4 text-sm text-muted-foreground" role="status">
                {t("A different device is subscribed. Open this page on that device to turn its notifications off.")}
              </p>
              <Button
                type="button"
                className="min-h-11"
                onClick={() => void subscribe()}
                disabled={saveSubscription.isPending}
              >
                {saveSubscription.isPending ? t("Enabling…") : t("Enable notifications on this device")}
              </Button>
            </div>
          ) : subscribed ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-green-700/30 bg-green-50 p-4 text-green-950" role="status">
                <BellRing className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <p className="font-medium">{t("Notifications are enabled for this device.")}</p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button
                  type="button"
                  className="min-h-11"
                  onClick={() => void sendTestNotification()}
                  disabled={sendTest.isPending}
                >
                  {sendTest.isPending ? t("Sending…") : t("Send a test notification")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => void unsubscribe()}
                  disabled={deleteSubscription.isPending}
                >
                  {deleteSubscription.isPending ? t("Updating…") : t("Turn off notifications")}
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                {t("Notifications are off. Your browser will ask for permission only after you choose to enable them.")}
              </p>
              <Button
                type="button"
                className="min-h-11"
                onClick={() => void subscribe()}
                disabled={saveSubscription.isPending}
              >
                {saveSubscription.isPending ? t("Enabling…") : t("Enable notifications")}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function decodeBase64Url(value: string) {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  return Uint8Array.from(raw, (character) => character.charCodeAt(0));
}
