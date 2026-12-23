import { Router, type IRouter } from "express";
import { and, count, eq, sql } from "drizzle-orm";
import {
  db,
  familyAccountsTable,
  familySessionsTable,
} from "@workspace/db";
import {
  CreateFamilyAccountBody,
  CreateFamilyAccountResponse,
  DeleteFamilyAccountParams,
  DeleteFamilyAccountResponse,
  ListFamilyAccountsResponse,
  UpdateFamilyAccountBody,
  UpdateFamilyAccountParams,
  UpdateFamilyAccountResponse,
} from "@workspace/api-zod";
import {
  hashPassword,
  normalizeUsername,
  requireFamilyAdmin,
  requireFamilyAuth,
  requireSameOrigin,
} from "../middlewares/familyAuth";

const router: IRouter = Router();
const FAMILY_MEMBER_LIMIT = 14;
const FAMILY_ACCOUNT_LOCK_ID = "nuestra-historia-family-account-limit";

type FamilyAccountSummary = Pick<
  typeof familyAccountsTable.$inferSelect,
  "id" | "username" | "active" | "createdAt"
>;

function toFamilyAccount(account: FamilyAccountSummary) {
  return {
    id: account.id,
    username: account.username,
    active: account.active,
    createdAt: account.createdAt.toISOString(),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

router.get(
  "/admin/accounts",
  requireFamilyAuth,
  requireFamilyAdmin,
  async (_req, res): Promise<void> => {
    const accounts = await db
      .select({
        id: familyAccountsTable.id,
        username: familyAccountsTable.username,
        active: familyAccountsTable.active,
        createdAt: familyAccountsTable.createdAt,
      })
      .from(familyAccountsTable)
      .where(eq(familyAccountsTable.role, "member"))
      .orderBy(familyAccountsTable.createdAt);
    const result = ListFamilyAccountsResponse.parse({
      accounts: accounts.map(toFamilyAccount),
      limit: FAMILY_MEMBER_LIMIT,
      remaining: Math.max(0, FAMILY_MEMBER_LIMIT - accounts.length),
    });
    res.json(result);
  },
);

router.post(
  "/admin/accounts",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res): Promise<void> => {
    const parsed = CreateFamilyAccountBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Revisa el usuario y la contraseña." });
      return;
    }

    const username = normalizeUsername(parsed.data.username);
    const password = await hashPassword(parsed.data.password);
    let created: FamilyAccountSummary | null = null;
    let full = false;

    try {
      await db.transaction(async (tx) => {
        await tx.execute(
          sql`SELECT pg_advisory_xact_lock(hashtextextended(${FAMILY_ACCOUNT_LOCK_ID}, 0))`,
        );
        const [{ memberCount }] = await tx
          .select({ memberCount: count() })
          .from(familyAccountsTable)
          .where(eq(familyAccountsTable.role, "member"));
        if (memberCount >= FAMILY_MEMBER_LIMIT) {
          full = true;
          return;
        }
        const [account] = await tx
          .insert(familyAccountsTable)
          .values({
            username,
            passwordSalt: password.salt,
            passwordHash: password.hash,
            role: "member",
          })
          .returning({
            id: familyAccountsTable.id,
            username: familyAccountsTable.username,
            active: familyAccountsTable.active,
            createdAt: familyAccountsTable.createdAt,
          });
        created = account;
      });
    } catch (error) {
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: "Ese nombre de usuario ya existe." });
        return;
      }
      throw error;
    }

    if (full) {
      res.status(409).json({
        error: "Ya se crearon las 14 cuentas familiares disponibles.",
      });
      return;
    }
    if (!created) {
      res.status(500).json({ error: "No se pudo crear la cuenta." });
      return;
    }

    res.status(201).json(
      CreateFamilyAccountResponse.parse(toFamilyAccount(created)),
    );
  },
);

router.patch(
  "/admin/accounts/:accountId",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res): Promise<void> => {
    const params = UpdateFamilyAccountParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "La cuenta seleccionada no es válida." });
      return;
    }
    const parsed = UpdateFamilyAccountBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Revisa los cambios de la cuenta." });
      return;
    }
    const data = parsed.data;
    if (
      data.username === undefined &&
      data.password === undefined &&
      data.active === undefined
    ) {
      res.status(400).json({ error: "No hay cambios para guardar." });
      return;
    }

    const update: {
      username?: string;
      active?: boolean;
      passwordSalt?: string;
      passwordHash?: string;
    } = {};
    if (data.username !== undefined) {
      update.username = normalizeUsername(data.username);
    }
    if (data.active !== undefined) update.active = data.active;
    if (data.password !== undefined) {
      const password = await hashPassword(data.password);
      update.passwordSalt = password.salt;
      update.passwordHash = password.hash;
    }

    try {
      const account = await db.transaction(async (tx) => {
        const [updatedAccount] = await tx
          .update(familyAccountsTable)
          .set(update)
          .where(
            and(
              eq(familyAccountsTable.id, params.data.accountId),
              eq(familyAccountsTable.role, "member"),
            ),
          )
          .returning({
            id: familyAccountsTable.id,
            username: familyAccountsTable.username,
            active: familyAccountsTable.active,
            createdAt: familyAccountsTable.createdAt,
          });

        if (
          updatedAccount &&
          (data.password !== undefined || data.active === false)
        ) {
          await tx
            .delete(familySessionsTable)
            .where(eq(familySessionsTable.accountId, updatedAccount.id));
        }

        return updatedAccount;
      });

      if (!account) {
        res.status(404).json({ error: "No se encontró la cuenta familiar." });
        return;
      }

      res.json(
        UpdateFamilyAccountResponse.parse(toFamilyAccount(account)),
      );
    } catch (error) {
      if (isUniqueViolation(error)) {
        res.status(409).json({ error: "Ese nombre de usuario ya existe." });
        return;
      }
      throw error;
    }
  },
);

router.delete(
  "/admin/accounts/:accountId",
  requireSameOrigin,
  requireFamilyAuth,
  requireFamilyAdmin,
  async (req, res): Promise<void> => {
    const params = DeleteFamilyAccountParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "La cuenta seleccionada no es válida." });
      return;
    }
    const [deleted] = await db
      .delete(familyAccountsTable)
      .where(
        and(
          eq(familyAccountsTable.id, params.data.accountId),
          eq(familyAccountsTable.role, "member"),
        ),
      )
      .returning({ id: familyAccountsTable.id });
    if (!deleted) {
      res.status(404).json({ error: "No se encontró la cuenta familiar." });
      return;
    }

    DeleteFamilyAccountResponse.parse(undefined);
    res.status(204).send();
  },
);

export default router;
