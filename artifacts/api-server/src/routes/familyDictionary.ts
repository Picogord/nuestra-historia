
import { Router, type IRouter, type Response } from "express";
import { pool } from "@workspace/db";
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

function validId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function handleError(res: Response) {
  res.status(500).json({
    error: "No se pudo completar la operación. Inténtalo de nuevo.",
  });
}

// Todos los familiares pueden consultar el diccionario.
// Administración también puede consultar las entradas retiradas.
router.get("/family-dictionary", requireFamilyAuth, async (_req, res) => {
  try {
    const isAdmin = res.locals.familyUser.role === "admin";

    const result = await pool.query(
      `SELECT
         d.*,
         a.username AS author_username
       FROM family_dictionary d
       LEFT JOIN family_accounts a ON a.id = d.author_account_id
       ${isAdmin ? "" : "WHERE d.is_archived = FALSE"}
       ORDER BY lower(d.word), d.created_at`,
    );

    res.json({ items: result.rows });
  } catch {
    handleError(res);
  }
});

// Cualquier familiar autenticado puede publicar.
router.post(
  "/family-dictionary",
  requireSameOrigin,
  requireFamilyAuth,
  async (req, res) => {
    const { word, meaning, example, origin } = req.body ?? {};

    if (
      !validText(word, 1, 100) ||
      !validText(meaning, 1, 3000) ||
      !validText(example, 1, 1500) ||
      !validText(origin, 1, 1000)
    ) {
      res.status(400).json({
        error: "Completa los cuatro campos respetando sus límites de caracteres.",
      });
      return;
    }

    try {
      const result = await pool.query(
        `INSERT INTO family_dictionary
          (word, meaning, example, origin, author_account_id)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING *`,
        [
          word.trim(),
          meaning.trim(),
          example.trim(),
          origin.trim(),
          res.locals.familyUser.id,
        ],
      );

      const item = result.rows[0];

      const author = await pool.query(
        "SELECT username FROM family_accounts WHERE id = $1",
        [item.author_account_id],
      );

      res.status(201).json({
        ...item,
        author_username: author.rows[0]?.username ?? null,
      });
    } catch {
      handleError(res);
    }
  },
);

// Solo administración puede corregir entradas.
// La autoría original nunca se modifica.
router.patch(
  "/family-dictionary/:id",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res) => {
    const id = req.params.id;
    const { word, meaning, example, origin } = req.body ?? {};

    if (
      !validId(id) ||
      !validText(word, 1, 100) ||
      !validText(meaning, 1, 3000) ||
      !validText(example, 1, 1500) ||
      !validText(origin, 1, 1000)
    ) {
      res.status(400).json({
        error: "Revisa los cuatro campos de la entrada.",
      });
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE family_dictionary
         SET word = $1,
             meaning = $2,
             example = $3,
             origin = $4,
             updated_by_account_id = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [
          word.trim(),
          meaning.trim(),
          example.trim(),
          origin.trim(),
          res.locals.familyUser.id,
          id,
        ],
      );

      if (!result.rows[0]) {
        res.status(404).json({ error: "No se encontró la entrada." });
        return;
      }

      const item = result.rows[0];

      const author = await pool.query(
        "SELECT username FROM family_accounts WHERE id = $1",
        [item.author_account_id],
      );

      res.json({
        ...item,
        author_username: author.rows[0]?.username ?? null,
      });
    } catch {
      handleError(res);
    }
  },
);

// Solo administración puede retirar entradas.
// No se elimina el registro ni se pierde su autoría.
router.delete(
  "/family-dictionary/:id",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res) => {
    const id = req.params.id;

    if (!validId(id)) {
      res.status(400).json({ error: "La entrada seleccionada no es válida." });
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE family_dictionary
         SET is_archived = TRUE,
             updated_by_account_id = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING id`,
        [res.locals.familyUser.id, id],
      );

      if (!result.rows[0]) {
        res.status(404).json({ error: "No se encontró la entrada." });
        return;
      }

      res.status(204).send();
    } catch {
      handleError(res);
    }
  },
);

export default router;
