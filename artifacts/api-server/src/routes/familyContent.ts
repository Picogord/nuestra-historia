import { Router, type IRouter } from "express";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  db, familyPeopleTable, familyRelationshipsTable,
  familyStoriesTable, familyEventsTable,
} from "@workspace/db";
import { requireFamilyAuth, requireSameOrigin } from "../middlewares/familyAuth";

const router: IRouter = Router();
const validDate = (value: unknown) => value === null || value === undefined || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)));
const clean = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
const ownerOrAdmin = (ownerId: string | null, user: { id: string; role: string }) => user.role === "admin" || ownerId === user.id;

// Árbol familiar
router.get("/content/people", requireFamilyAuth, async (_req, res) => {
  const people = await db.select().from(familyPeopleTable).orderBy(asc(familyPeopleTable.fullName));
  const relationships = await db.select().from(familyRelationshipsTable);
  res.json({ people, relationships });
});
router.post("/content/people", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const fullName = clean(req.body?.fullName, 120);
  const birthDate = req.body?.birthDate || null;
  const deathDate = req.body?.deathDate || null;
  const notes = clean(req.body?.notes, 2000) || null;
  if (fullName.length < 2 || !validDate(birthDate) || !validDate(deathDate) || (birthDate && deathDate && deathDate < birthDate)) {
    res.status(400).json({ error: "Revisa el nombre y las fechas de la persona." }); return;
  }
  const [person] = await db.insert(familyPeopleTable).values({ fullName, birthDate, deathDate, notes, createdByAccountId: res.locals.familyUser.id }).returning();
  res.status(201).json(person);
});
router.patch("/content/people/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const [existing] = await db.select().from(familyPeopleTable).where(eq(familyPeopleTable.id, req.params.id)).limit(1);
  if (!existing) { res.status(404).json({ error: "No encontramos a esa persona." }); return; }
  if (!ownerOrAdmin(existing.createdByAccountId, res.locals.familyUser)) { res.status(403).json({ error: "No tienes permiso para modificar este registro." }); return; }
  const fullName = clean(req.body?.fullName, 120);
  const birthDate = req.body?.birthDate || null;
  const deathDate = req.body?.deathDate || null;
  const notes = clean(req.body?.notes, 2000) || null;
  if (fullName.length < 2 || !validDate(birthDate) || !validDate(deathDate) || (birthDate && deathDate && deathDate < birthDate)) { res.status(400).json({ error: "Revisa el nombre y las fechas." }); return; }
  const [person] = await db.update(familyPeopleTable).set({ fullName, birthDate, deathDate, notes, updatedAt: new Date() }).where(eq(familyPeopleTable.id, existing.id)).returning();
  res.json(person);
});
router.delete("/content/people/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  if (res.locals.familyUser.role !== "admin") { res.status(403).json({ error: "Solo administración puede eliminar personas." }); return; }
  const deleted = await db.delete(familyPeopleTable).where(eq(familyPeopleTable.id, req.params.id)).returning({ id: familyPeopleTable.id });
  if (!deleted.length) { res.status(404).json({ error: "No encontramos a esa persona." }); return; }
  res.status(204).end();
});
router.post("/content/relationships", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const { personId, relatedPersonId, relationshipType } = req.body ?? {};
  if (typeof personId !== "string" || typeof relatedPersonId !== "string" || personId === relatedPersonId || !["parent", "child", "spouse", "sibling"].includes(relationshipType)) { res.status(400).json({ error: "Selecciona dos personas distintas y un parentesco válido." }); return; }
  const [relationship] = await db.insert(familyRelationshipsTable).values({ personId, relatedPersonId, relationshipType, createdByAccountId: res.locals.familyUser.id }).onConflictDoNothing().returning();
  if (!relationship) { res.status(409).json({ error: "Ese vínculo ya existe." }); return; }
  res.status(201).json(relationship);
});
router.delete("/content/relationships/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  if (res.locals.familyUser.role !== "admin") { res.status(403).json({ error: "Solo administración puede eliminar vínculos." }); return; }
  await db.delete(familyRelationshipsTable).where(eq(familyRelationshipsTable.id, req.params.id)); res.status(204).end();
});

// Historias
router.get("/content/stories", requireFamilyAuth, async (_req, res) => res.json(await db.select().from(familyStoriesTable).orderBy(desc(familyStoriesTable.createdAt))));
router.post("/content/stories", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const title = clean(req.body?.title, 160), body = clean(req.body?.body, 20000), eventDate = req.body?.eventDate || null;
  if (title.length < 2 || !body || !validDate(eventDate)) { res.status(400).json({ error: "Añade un título y el relato de la historia." }); return; }
  const [story] = await db.insert(familyStoriesTable).values({ title, body, eventDate, authorAccountId: res.locals.familyUser.id }).returning(); res.status(201).json(story);
});
router.patch("/content/stories/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const [old] = await db.select().from(familyStoriesTable).where(eq(familyStoriesTable.id, req.params.id)).limit(1);
  if (!old) { res.status(404).json({ error: "Historia no encontrada." }); return; }
  if (!ownerOrAdmin(old.authorAccountId, res.locals.familyUser)) { res.status(403).json({ error: "Solo quien la escribió o administración puede editarla." }); return; }
  const title = clean(req.body?.title, 160), body = clean(req.body?.body, 20000), eventDate = req.body?.eventDate || null;
  if (title.length < 2 || !body || !validDate(eventDate)) { res.status(400).json({ error: "Revisa el título, el relato y la fecha." }); return; }
  const [story] = await db.update(familyStoriesTable).set({ title, body, eventDate, updatedAt: new Date() }).where(eq(familyStoriesTable.id, old.id)).returning(); res.json(story);
});
router.delete("/content/stories/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const [old] = await db.select().from(familyStoriesTable).where(eq(familyStoriesTable.id, req.params.id)).limit(1);
  if (!old) { res.status(404).json({ error: "Historia no encontrada." }); return; }
  if (!ownerOrAdmin(old.authorAccountId, res.locals.familyUser)) { res.status(403).json({ error: "No tienes permiso para eliminarla." }); return; }
  await db.delete(familyStoriesTable).where(eq(familyStoriesTable.id, old.id)); res.status(204).end();
});

// Fechas familiares
router.get("/content/events", requireFamilyAuth, async (_req, res) => res.json(await db.select().from(familyEventsTable).orderBy(asc(familyEventsTable.eventDate))));
router.post("/content/events", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const title = clean(req.body?.title, 160), description = clean(req.body?.description, 2000) || null, eventDate = req.body?.eventDate, eventType = req.body?.eventType || "other";
  if (title.length < 2 || !validDate(eventDate) || !eventDate || !["birthday", "anniversary", "memorial", "other"].includes(eventType)) { res.status(400).json({ error: "Revisa el nombre, la fecha y el tipo de acontecimiento." }); return; }
  const [event] = await db.insert(familyEventsTable).values({ title, description, eventDate, eventType, createdByAccountId: res.locals.familyUser.id }).returning(); res.status(201).json(event);
});
router.patch("/content/events/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const [old] = await db.select().from(familyEventsTable).where(eq(familyEventsTable.id, req.params.id)).limit(1);
  if (!old) { res.status(404).json({ error: "Fecha no encontrada." }); return; }
  if (!ownerOrAdmin(old.createdByAccountId, res.locals.familyUser)) { res.status(403).json({ error: "No tienes permiso para editarla." }); return; }
  const title = clean(req.body?.title, 160), description = clean(req.body?.description, 2000) || null, eventDate = req.body?.eventDate, eventType = req.body?.eventType || "other";
  if (title.length < 2 || !validDate(eventDate) || !eventDate || !["birthday", "anniversary", "memorial", "other"].includes(eventType)) { res.status(400).json({ error: "Revisa los datos del acontecimiento." }); return; }
  const [event] = await db.update(familyEventsTable).set({ title, description, eventDate, eventType, updatedAt: new Date() }).where(eq(familyEventsTable.id, old.id)).returning(); res.json(event);
});
router.delete("/content/events/:id", requireSameOrigin, requireFamilyAuth, async (req, res) => {
  const [old] = await db.select().from(familyEventsTable).where(eq(familyEventsTable.id, req.params.id)).limit(1);
  if (!old) { res.status(404).json({ error: "Fecha no encontrada." }); return; }
  if (!ownerOrAdmin(old.createdByAccountId, res.locals.familyUser)) { res.status(403).json({ error: "No tienes permiso para eliminarla." }); return; }
  await db.delete(familyEventsTable).where(eq(familyEventsTable.id, old.id)); res.status(204).end();
});

export default router;
