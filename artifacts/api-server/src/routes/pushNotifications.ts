import { randomUUID } from "node:crypto";
import { getAuth } from "@clerk/express";
import { and, eq } from "drizzle-orm";
import { sendNotification, setVapidDetails } from "web-push";
import { Router, type IRouter, type Request, type Response } from "express";

import { db, pushSubscriptionsTable } from "@workspace/db";
import {
  DeletePushSubscriptionBody,
  DeletePushSubscriptionResponse,
  GetMyPushSubscriptionResponse,
  GetPushNotificationConfigResponse,
  SavePushSubscriptionBody,
  SavePushSubscriptionResponse,
  SendPushNotificationTestResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

const vapidPublicKey = process.env.VAPID_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT;
let pushReady = false;

if (vapidPublicKey && vapidPrivateKey && vapidSubject) {
  setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
  pushReady = true;
}

function requireUser(req: Request, res: Response): string | null {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Sign in to manage push notifications." });
    return null;
  }
  return userId;
}

router.get("/notifications/push/config", (_req, res): void => {
  res.json(
    GetPushNotificationConfigResponse.parse({
      enabled: pushReady,
      publicKey: pushReady ? vapidPublicKey : null,
    }),
  );
});

router.get(
  "/notifications/push/subscriptions/me",
  async (req, res): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const [subscription] = await db
      .select({ id: pushSubscriptionsTable.id })
      .from(pushSubscriptionsTable)
      .where(eq(pushSubscriptionsTable.userId, userId))
      .limit(1);

    res.json(
      GetMyPushSubscriptionResponse.parse({ subscribed: Boolean(subscription) }),
    );
  },
);

router.post(
  "/notifications/push/subscriptions",
  async (req, res): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    if (!pushReady) {
      res.status(503).json({ error: "Push notifications are not configured." });
      return;
    }

    const parsed = SavePushSubscriptionBody.safeParse(req.body);
    if (!parsed.success || new URL(parsed.success ? parsed.data.endpoint : "https://invalid").protocol !== "https:") {
      res.status(400).json({ error: "A valid HTTPS push subscription is required." });
      return;
    }

    const { endpoint, keys } = parsed.data;
    await db
      .insert(pushSubscriptionsTable)
      .values({
        id: randomUUID(),
        userId,
        endpoint,
        p256dh: keys.p256dh,
        auth: keys.auth,
      })
      .onConflictDoUpdate({
        target: pushSubscriptionsTable.endpoint,
        set: {
          userId,
          p256dh: keys.p256dh,
          auth: keys.auth,
          updatedAt: new Date(),
        },
      });

    res.json(SavePushSubscriptionResponse.parse({ subscribed: true }));
  },
);

router.delete(
  "/notifications/push/subscriptions",
  async (req, res): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;

    const parsed = DeletePushSubscriptionBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "A valid push endpoint is required." });
      return;
    }

    await db
      .delete(pushSubscriptionsTable)
      .where(
        and(
          eq(pushSubscriptionsTable.endpoint, parsed.data.endpoint),
          eq(pushSubscriptionsTable.userId, userId),
        ),
      );

    res.json(DeletePushSubscriptionResponse.parse({ subscribed: false }));
  },
);

router.post(
  "/notifications/push/test",
  async (req, res): Promise<void> => {
    const userId = requireUser(req, res);
    if (!userId) return;
    if (!pushReady) {
      res.status(503).json({ error: "Push notifications are not configured." });
      return;
    }

    const subscriptions = await db
      .select()
      .from(pushSubscriptionsTable)
      .where(eq(pushSubscriptionsTable.userId, userId));

    if (!subscriptions.length) {
      res.json(SendPushNotificationTestResponse.parse({ sent: 0 }));
      return;
    }

    const results = await Promise.all(
      subscriptions.map(async (subscription) => {
        try {
          await sendNotification(
            {
              endpoint: subscription.endpoint,
              keys: {
                p256dh: subscription.p256dh,
                auth: subscription.auth,
              },
            },
            JSON.stringify({
              title: "Namaku Chalikkam",
              body: "Push notifications are working on this device.",
              url: "./",
            }),
          );
          return true;
        } catch (error) {
          const statusCode =
            typeof error === "object" && error !== null && "statusCode" in error
              ? Number(error.statusCode)
              : 0;
          if (statusCode === 404 || statusCode === 410) {
            await db
              .delete(pushSubscriptionsTable)
              .where(eq(pushSubscriptionsTable.endpoint, subscription.endpoint));
          } else {
            req.log.warn({ err: error }, "Push notification test delivery failed");
          }
          return false;
        }
      }),
    );

    res.json(
      SendPushNotificationTestResponse.parse({
        sent: results.filter(Boolean).length,
      }),
    );
  },
);

export default router;
