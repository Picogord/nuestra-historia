import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { pool } from "@workspace/db";
import { requireFamilyAuth, requireFamilyAdmin, requireSameOrigin } from "../middlewares/familyAuth";

const router: IRouter = Router();
type ModuleName = "people" | "relationships" | "stories" | "events" | "photos";
const TABLES: Record<ModuleName, string> = {
  people: "family_people", relationships: "family_relationships", stories: "family_stories",
  events: "family_events", photos: "family_photos",
};
const FIELDS: Record<Exclude<ModuleName, "photos">, { input: string; column: string }[]> = {
  people: [{ input: "full_name", column: "full_name" }, { input: "birth_date", column: "birth_date" }, { input: "death_date", column: "death_date" }, { input: "notes", column: "notes" }],
  relationships: [{ input: "person_id", column: "person_id" }, { input: "related_person_id", column: "related_person_id" }, { input: "relationship_type", column: "relationship_type" }],
  stories: [{ input: "title", column: "title" }, { input: "content", column: "body" }, { input: "event_date", column: "event_date" }],
  events: [{ input: "title", column: "title" }, { input: "description", column: "description" }, { input: "event_date", column: "event_date" }, { input: "event_type", column: "event_type" }],
};
const REQUIRED: Record<Exclude<ModuleName, "photos">, string[]> = {
  people: ["full_name"], relationships: ["person_id", "related_person_id", "relationship_type"],
  stories: ["title", "content"], events: ["title", "event_date"],
};
const OWNER: Record<ModuleName, string> = {
  people: "created_by_account_id", relationships: "created_by_account_id", stories: "author_account_id",
  events: "created_by_account_id", photos: "uploaded_by_account_id",
};
function moduleName(value: string | string[] | undefined): ModuleName | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "string" && Object.prototype.hasOwnProperty.call(TABLES, candidate)
    ? candidate as ModuleName
    : null;
}

function routeId(value: string | string[] | undefined): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "string" && candidate.length > 0 ? candidate : null;
}
function currentUser(res: Response) { return res.locals.familyUser as { id: string; role: "admin" | "member" }; }
function storageConfig() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const bucket = process.env.SUPABASE_STORAGE_BUCKET || "family-photos";
  if (!url || !key) throw new Error("Falta configurar SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en Render para habilitar la galería de fotografías.");
  return { url, key, bucket };
}
function validBody(body: unknown, fields: { input: string; column: string }[]) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const source = body as Record<string, unknown>;
  const result: { input: string; column: string; value: string | null }[] = [];
  for (const field of fields) if (field.input in source) {
    const value = source[field.input];
    if (value !== null && typeof value !== "string") return null;
    result.push({ ...field, value: value === "" ? null : value as string | null });
  }
  return result;
}
function fail(res: Response, error: unknown) {
  console.error("[family-content] operation failed:", error instanceof Error ? error.message : String(error));
  const message = error instanceof Error && error.message.startsWith("Falta configurar") ? error.message : "No se pudo completar la operación. Revisa la conexión e inténtalo de nuevo.";
  res.status(500).json({ error: message });
}
async function signedPhotoUrl(path: string) {
  const { url, key, bucket } = storageConfig();
  const response = await fetch(`${url}/storage/v1/object/sign/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}`, {
    method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ expiresIn: 3600 }),
  });
  if (!response.ok) throw new Error("No se pudo abrir una fotografía de la galería.");
  const data = await response.json() as { signedURL?: string };
  if (!data.signedURL) throw new Error("Supabase no devolvió el enlace privado de la fotografía.");
  return data.signedURL.startsWith("http") ? data.signedURL : `${url}/storage/v1${data.signedURL}`;
}

router.get("/family-content/:module", requireFamilyAuth, async (req, res) => {
  const name = moduleName(req.params.module);
  if (!name) { res.status(404).json({ error: "Módulo no encontrado." }); return; }
  try {
    const result = name === "stories"
  ? await pool.query(
      `SELECT stories.*, accounts.username AS author_username
       FROM ${TABLES[name]} stories
       LEFT JOIN family_accounts accounts
       ON accounts.id = stories.${OWNER[name]}
       ORDER BY stories.created_at DESC`
    )
  : await pool.query(`SELECT * FROM ${TABLES[name]} ORDER BY created_at DESC`);
    if (name === "photos") {
      const items = await Promise.all(result.rows.map(async (row) => ({ ...row, created_by: row[OWNER[name]], image_url: await signedPhotoUrl(row.storage_path) })));
      res.json({ items }); return;
    }
    res.json({ items: result.rows.map((row) => ({ ...row, created_by: row[OWNER[name]], ...(name === "stories" ? { content: row.body } : {}) })) });
  } catch (error) { fail(res, error); }
});

router.post("/family-content/:module", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const name = moduleName(req.params.module);
  if (!name) { res.status(404).json({ error: "Módulo no encontrado." }); return; }
  try {
    if (name === "photos") {
      const { title, description, image_data, mime_type } = req.body ?? {};
      if (typeof title !== "string" || title.trim().length < 2 || typeof image_data !== "string" || !/^data:image\/(jpeg|png|webp|gif);base64,/.test(image_data) || typeof mime_type !== "string") {
        res.status(400).json({ error: "Selecciona una imagen JPG, PNG, WEBP o GIF y escribe un título." }); return;
      }
      const imageMatch = image_data.match(/^data:(image\/(?:jpeg|png|webp|gif));base64,/);
      if (!imageMatch || imageMatch[1] !== mime_type) { res.status(400).json({ error: "El formato de la fotografía no es válido." }); return; }
      const raw = image_data.slice(image_data.indexOf(",") + 1);
      const bytes = Buffer.from(raw, "base64");
      if (!bytes.length || bytes.length > 10 * 1024 * 1024) { res.status(400).json({ error: "La fotografía debe pesar como máximo 10 MB." }); return; }
      const { url, key, bucket } = storageConfig();
      const extension = mime_type === "image/jpeg" ? "jpg" : mime_type.split("/")[1];
      const path = `${currentUser(res).id}/${randomUUID()}.${extension}`;
      const upload = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${path.split("/").map(encodeURIComponent).join("/")}`, {
        method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": mime_type, "x-upsert": "false" }, body: bytes,
      });
      if (!upload.ok) { const detail = await upload.text(); throw new Error(`No se pudo subir la fotografía. Revisa que exista el bucket privado «${bucket}». ${detail.slice(0,180)}`); }
      const saved = await pool.query(`INSERT INTO family_photos (title, description, storage_path, mime_type, file_size, uploaded_by_account_id) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`, [title.trim(), typeof description === "string" ? description : null, path, mime_type, bytes.length, currentUser(res).id]);
      res.status(201).json({ ...saved.rows[0], image_url: await signedPhotoUrl(path) }); return;
    }
    const fields = FIELDS[name];
    const values = validBody(req.body, fields);
    if (!values || REQUIRED[name].some((key) => !values.find((v) => v.input === key)?.value?.trim())) { res.status(400).json({ error: "Completa los campos obligatorios." }); return; }
    const columns = [...values.map((v) => v.column), OWNER[name]];
    const params = [...values.map((v) => v.value), currentUser(res).id];
    const placeholders = params.map((_, i) => `$${i + 1}`).join(", ");
    const result = await pool.query(`INSERT INTO ${TABLES[name]} (${columns.join(", ")}) VALUES (${placeholders}) RETURNING *`, params);
    res.status(201).json({ ...result.rows[0], created_by: result.rows[0][OWNER[name]], ...(name === "stories" ? { content: result.rows[0].body } : {}) });
  } catch (error) { fail(res, error); }
});

router.patch("/family-content/:module/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const name = moduleName(req.params.module);
  if (!name || name === "photos") { res.status(404).json({ error: "Este tipo de registro no permite esa edición." }); return; }
  const id = routeId(req.params.id);
  if (!id) { res.status(400).json({ error: "El registro seleccionado no es válido." }); return; }
  const values = validBody(req.body, FIELDS[name]);
  if (!values?.length) { res.status(400).json({ error: "No hay cambios válidos." }); return; }
  try {
    const params: (string | null)[] = values.map((v) => v.value);
    const assignments = values.map((v, i) => `${v.column} = $${i + 1}`).join(", ");
    params.push(id);
    let ownerClause = "";
    if (currentUser(res).role !== "admin") { params.push(currentUser(res).id); ownerClause = ` AND ${OWNER[name]} = $${params.length}`; }
    const result = await pool.query(`UPDATE ${TABLES[name]} SET ${assignments}, updated_at = NOW() WHERE id = $${values.length + 1}${ownerClause} RETURNING *`, params);
    if (!result.rows[0]) { res.status(404).json({ error: "No se encontró el registro o no tienes permiso para editarlo." }); return; }
    res.json({ ...result.rows[0], created_by: result.rows[0][OWNER[name]], ...(name === "stories" ? { content: result.rows[0].body } : {}) });
  } catch (error) { fail(res, error); }
});

router.delete("/family-content/:module/:id", requireSameOrigin, requireFamilyAuth, requireFamilyAdmin, async (req, res) => {
  const name = moduleName(req.params.module);
  if (!name) { res.status(404).json({ error: "Módulo no encontrado." }); return; }

  const id = routeId(req.params.id);
  if (!id) { res.status(400).json({ error: "El registro seleccionado no es válido." }); return; }
  
  try {
    if (name === "photos") {
      const { rows } = await pool.query("SELECT storage_path FROM family_photos WHERE id = $1", [id]);
      if (!rows[0]) { res.status(404).json({ error: "No se encontró la fotografía." }); return; }
      const { url, key, bucket } = storageConfig();
      await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}`, { method: "DELETE", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify({ prefixes: [rows[0].storage_path] }) });
    }
    const result = await pool.query(`DELETE FROM ${TABLES[name]} WHERE id = $1 RETURNING id`, [id]);
    if (!result.rows[0]) { res.status(404).json({ error: "No se encontró el registro." }); return; }
    res.status(204).send();
  } catch (error) { fail(res, error); }
});

export default router;
