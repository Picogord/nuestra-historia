import { Router, type IRouter, type Response } from "express";
import { pool } from "@workspace/db";
import { sendFamilyPush } from "../lib/familyPush";
import {
  requireFamilyAuth,
  requireFamilyAdmin,
  requireSameOrigin,
} from "../middlewares/familyAuth";

const router: IRouter = Router();

function validText(value: unknown, min: number, max: number): value is string {
  return typeof value === "string" &&
    value.trim().length >= min &&
    value.trim().length <= max;
}

function handleError(res: Response) {
  res.status(500).json({
    error: "No se pudo completar la operación. Inténtalo de nuevo.",
  });
}

// Todos los familiares pueden consultar las actualizaciones.
router.get("/family-updates", requireFamilyAuth, async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM family_updates ORDER BY created_at DESC",
    );
    res.json({ items: result.rows });
  } catch {
    handleError(res);
  }
});

// Solo administración puede publicar.
router.post(
  "/family-updates",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res) => {
    const { title, body } = req.body ?? {};

    if (!validText(title, 2, 160) || !validText(body, 1, 20000)) {
      res.status(400).json({
        error: "El título debe tener entre 2 y 160 caracteres y el contenido no puede estar vacío.",
      });
      return;
    }

    try {
            const result = await pool.query(
        `INSERT INTO family_updates (title, body, created_by_account_id)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [title.trim(), body.trim(), res.locals.familyUser.id],
      );

      const update = result.rows[0];

      res.status(201).json(update);

      try {
        await sendFamilyPush(
          `Nueva actualización: ${update.title}`,
          update.body,
        );
      } catch (error) {
        console.error(
          "[family-push] Error al enviar las notificaciones:",
          error,
        );
      }
    } catch {
      handleError(res);
    }
  },
);

// Solo administración puede editar.
router.patch(
  "/family-updates/:id",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res) => {
    const { title, body } = req.body ?? {};
    const id = req.params.id;

    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ||
      !validText(title, 2, 160) ||
      !validText(body, 1, 20000)
    ) {
      res.status(400).json({ error: "Revisa el título y el contenido." });
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE family_updates
         SET title = $1, body = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [title.trim(), body.trim(), id],
      );

      if (!result.rows[0]) {
        res.status(404).json({ error: "No se encontró la actualización." });
        return;
      }

      res.json(result.rows[0]);
    } catch {
      handleError(res);
    }
  },
);

// Solo administración puede eliminar.
router.delete(
  "/family-updates/:id",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res) => {
    const id = req.params.id;

    if (
      typeof id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ) {
      res.status(400).json({ error: "La actualización seleccionada no es válida." });
      return;
    }

    try {
      const result = await pool.query(
        "DELETE FROM family_updates WHERE id = $1 RETURNING id",
        [id],
      );

      if (!result.rows[0]) {
        res.status(404).json({ error: "No se encontró la actualización." });
        return;
      }

      res.status(204).send();
    } catch {
      handleError(res);
    }
  },
);

export default router;
