import * as webPush from "web-push";
import { pool } from "@workspace/db";

const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;
const subject = process.env.VAPID_SUBJECT;

if (publicKey && privateKey && subject) {
  webPush.setVapidDetails(subject, publicKey, privateKey);
}

export async function sendFamilyPush(
  title: string,
  body: string,
): Promise<void> {
  if (!publicKey || !privateKey || !subject) {
    console.warn("[family-push] VAPID no está configurado.");
    return;
  }

  const result = await pool.query(
    `SELECT endpoint, p256dh, auth
     FROM family_push_subscriptions`,
  );

  const payload = JSON.stringify({
    title,
    body: body.length > 180 ? `${body.slice(0, 177)}...` : body,
    url: "/actualizaciones",
  });

  const deliveries = await Promise.allSettled(
    result.rows.map(async (row) => {
      try {
        await webPush.sendNotification(
          {
            endpoint: row.endpoint,
            keys: {
              p256dh: row.p256dh,
              auth: row.auth,
            },
          },
          payload,
        );
      } catch (error) {
        const statusCode =
          typeof error === "object" &&
          error !== null &&
          "statusCode" in error
            ? Number(error.statusCode)
            : undefined;

        if (statusCode === 404 || statusCode === 410) {
          await pool.query(
            "DELETE FROM family_push_subscriptions WHERE endpoint = $1",
            [row.endpoint],
          );
          return;
        }

        throw error;
      }
    }),
  );

  const failed = deliveries.filter(
    (delivery) => delivery.status === "rejected",
  ).length;

  if (failed > 0) {
    console.warn(
      `[family-push] No se pudieron enviar ${failed} notificaciones.`,
    );
  }
}
