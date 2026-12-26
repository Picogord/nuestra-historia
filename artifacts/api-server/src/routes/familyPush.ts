
import { Router, type IRouter } from "express";
import { pool } from "@workspace/db";
import {
  requireFamilyAuth,
  requireSameOrigin,
} from "../middlewares/familyAuth";

const router: IRouter = Router();

function validSubscription(value: unknown): value is {
  endpoint: string;
  keys: { p256dh: string; auth: string };
} {
  if (!value || typeof value !== "object") return false;

  const subscription = value as Record<string, unknown>;
  const keys = subscription.keys as Record<string, unknown> | undefined;

  if (
    typeof subscription.endpoint !== "string" ||
    typeof subscription.keys !== "object" ||
    !keys ||
    typeof keys.p256dh !== "string" ||
    typeof keys.auth !== "string"
  ) {
    return false;
  }

  try {
    const url = new URL(subscription.endpoint);
    return (
      url.protocol === "https:" &&
      subscription.endpoint.length <= 2048 &&
      keys.p256dh.length > 0 &&
      keys.p256dh.length <= 512 &&
      keys.auth.length > 0 &&
      keys.auth.length <= 512
    );
  } catch {
    return false;
  }
}

// La clave pública puede consultarse desde el navegador.
router.get("/family-push/public-key", (_req, res) => {
  const publicKey = process.env.VAPID_PUBLIC_KEY;

  if (!publicKey) {
    res.status(503).json({
      error: "Las notificaciones todavía no están configuradas.",
    });
    return;
  }

  res.json({ publicKey });
});

// Registrar o actualizar la suscripción de este dispositivo.
router.post(
  "/family-push/subscribe",
  requireSameOrigin,
  requireFamilyAuth,
  async (req, res) => {
    if (!validSubscription(req.body)) {
      res.status(400).json({
        error: "La suscripción del dispositivo no es válida.",
      });
      return;
    }

    try {
      const { endpoint, keys } = req.body;

      await pool.query(
        `INSERT INTO family_push_subscriptions
          (account_id, endpoint, p256dh, auth)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (endpoint)
         DO UPDATE SET
           account_id = EXCLUDED.account_id,
           p256dh = EXCLUDED.p256dh,
           auth = EXCLUDED.auth,
           updated_at = NOW()`,
        [res.locals.familyUser.id, endpoint, keys.p256dh, keys.auth],
      );

      res.status(200).json({ success: true });
    } catch {
      res.status(500).json({
        error: "No se pudo registrar este dispositivo.",
      });
    }
  },
);

// Eliminar la suscripción de este dispositivo.
router.delete(
  "/family-push/subscribe",
  requireSameOrigin,
  requireFamilyAuth,
  async (req, res) => {
    const { endpoint } = req.body ?? {};

    if (typeof endpoint !== "string" || endpoint.length > 2048) {
      res.status(400).json({
        error: "El dispositivo seleccionado no es válido.",
      });
      return;
    }

    try {
      await pool.query(
        `DELETE FROM family_push_subscriptions
         WHERE endpoint = $1 AND account_id = $2`,
        [endpoint, res.locals.familyUser.id],
      );

      res.status(200).json({ success: true });
    } catch {
      res.status(500).json({
        error: "No se pudo eliminar la suscripción.",
      });
    }
  },
);

export default router;
