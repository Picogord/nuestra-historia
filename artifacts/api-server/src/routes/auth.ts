import { createHash, timingSafeEqual } from "node:crypto";
import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, familyAccountsTable, familySessionsTable } from "@workspace/db";
import {
  GetAuthStatusResponse,
  GetCurrentUserResponse,
  LoginBody,
  LoginResponse,
  LogoutResponse,
  SetupAdminBody,
  SetupAdminResponse,
} from "@workspace/api-zod";
import {
  clearFamilySessionCookie,
  clearLoginFailures,
  createLoginAttemptKey,
  FAMILY_SESSION_COOKIE,
  FAMILY_SESSION_MAX_AGE_MS,
  hashPassword,
  isLoginBlocked,
  issueFamilySessionToken,
  normalizeUsername,
  performDummyPasswordCheck,
  publicIdentity,
  recordLoginFailure,
  requireFamilyAuth,
  requireSameOrigin,
  saveFamilySession,
  sessionTokenHash,
  setFamilySessionCookie,
  verifyPassword,
} from "../middlewares/familyAuth";

const router: IRouter = Router();
const ADMIN_SETUP_LOCK_ID = "nuestra-historia-admin-bootstrap";
const RATE_LIMIT_MESSAGE =
  "Demasiados intentos. Espera 15 minutos antes de volver a intentarlo.";

function hashSetupToken(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

function matchesSetupToken(candidate: string, configured: string): boolean {
  const candidateDigest = hashSetupToken(candidate);
  const configuredDigest = hashSetupToken(configured);
  return timingSafeEqual(candidateDigest, configuredDigest);
}

function setupTokenIsConfigured(): boolean {
  return Boolean(
    process.env.ADMIN_SETUP_TOKEN &&
      process.env.ADMIN_SETUP_TOKEN.length >= 32,
  );
}

router.get("/auth/status", async (req, res): Promise<void> => {
  if (!process.env.DATABASE_URL) {
    res.status(503).json({
      error:
        "Falta DATABASE_URL. Configura una base de datos PostgreSQL para habilitar el acceso persistente.",
    });
    return;
  }

  try {
    const [{ count: adminCount }] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(familyAccountsTable)
      .where(eq(familyAccountsTable.role, "admin"));
    const adminExists = adminCount > 0;
    const missingConfiguration: Array<
      "ADMIN_SETUP_TOKEN" | "SESSION_SECRET"
    > = [];
    if (!process.env.SESSION_SECRET) {
      missingConfiguration.push("SESSION_SECRET");
    }
    if (!adminExists && !setupTokenIsConfigured()) {
      missingConfiguration.push("ADMIN_SETUP_TOKEN");
    }
    const ready = missingConfiguration.length === 0;
    const result = GetAuthStatusResponse.parse({
      ready,
      setupRequired: ready && !adminExists,
      missingConfiguration,
    });
    res.json(result);
  } catch {
    req.log.warn("Could not verify family authentication setup");
    res.status(503).json({
      error:
        "No se pudo consultar PostgreSQL. Verifica que la base de datos esté disponible y que el servidor tenga configurado DATABASE_URL.",
    });
  }
});

router.post("/auth/setup", requireSameOrigin, async (req, res): Promise<void> => {
  const parsed = SetupAdminBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Revisa los datos del formulario." });
    return;
  }

  const configuredToken = process.env.ADMIN_SETUP_TOKEN;
  if (!configuredToken || configuredToken.length < 32) {
    res.status(503).json({
      error:
        "La configuración inicial está pendiente. El responsable del proyecto debe configurar ADMIN_SETUP_TOKEN en las variables privadas del servicio de alojamiento.",
    });
    return;
  }
  if (!process.env.SESSION_SECRET) {
    res.status(503).json({
      error:
        "Falta configurar SESSION_SECRET en las variables privadas del servicio de alojamiento antes de activar el acceso.",
    });
    return;
  }
  const setupRateKey = createLoginAttemptKey(
    "admin-initial-setup",
    req.ip ?? "unknown",
  );
  if (!setupRateKey) {
    res.status(503).json({ error: "El acceso inicial no está disponible." });
    return;
  }
  if (await isLoginBlocked(setupRateKey)) {
    res.status(429).json({ error: RATE_LIMIT_MESSAGE });
    return;
  }
  if (!matchesSetupToken(parsed.data.setupToken, configuredToken)) {
    const newlyBlocked = await recordLoginFailure(setupRateKey);
    res.status(newlyBlocked ? 429 : 401).json({
      error: newlyBlocked
        ? RATE_LIMIT_MESSAGE
        : "No se pudo verificar el acceso inicial.",
    });
    return;
  }
  await clearLoginFailures(setupRateKey);

  const username = normalizeUsername(parsed.data.username);
  const password = await hashPassword(parsed.data.password);
  const sessionToken = issueFamilySessionToken();
  const expiresAt = new Date(Date.now() + FAMILY_SESSION_MAX_AGE_MS);

  const created = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${ADMIN_SETUP_LOCK_ID}, 0))`,
    );
    const [existing] = await tx
      .select({ id: familyAccountsTable.id })
      .from(familyAccountsTable)
      .limit(1);
    if (existing) return null;

    const [account] = await tx
      .insert(familyAccountsTable)
      .values({
        username,
        passwordSalt: password.salt,
        passwordHash: password.hash,
        role: "admin",
      })
      .returning({
        id: familyAccountsTable.id,
        username: familyAccountsTable.username,
        role: familyAccountsTable.role,
      });
    await tx.insert(familySessionsTable).values({
      accountId: account.id,
      tokenHash: sessionTokenHash(sessionToken),
      expiresAt,
    });
    return account;
  });

  if (!created) {
    res.status(409).json({
      error: "La configuración inicial ya se completó.",
    });
    return;
  }

  setFamilySessionCookie(req, res, sessionToken);
  res.status(201).json(
    SetupAdminResponse.parse({
      user: publicIdentity({
        id: created.id,
        username: created.username,
        role: "admin",
      }),
    }),
  );
});

router.post("/auth/login", requireSameOrigin, async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Introduce tu usuario y contraseña." });
    return;
  }
  if (!process.env.SESSION_SECRET) {
    res.status(503).json({
      error:
        "El acceso todavía no está configurado. El responsable del proyecto debe completar la configuración privada del servidor.",
    });
    return;
  }

  const username = normalizeUsername(parsed.data.username);
  const bucketKey = createLoginAttemptKey(username, req.ip ?? "unknown");
  if (!bucketKey) {
    res.status(503).json({ error: "El acceso todavía no está disponible." });
    return;
  }
  if (await isLoginBlocked(bucketKey)) {
    res.status(429).json({ error: RATE_LIMIT_MESSAGE });
    return;
  }

  const [account] = await db
    .select()
    .from(familyAccountsTable)
    .where(eq(familyAccountsTable.username, username))
    .limit(1);

  const validPassword = account
    ? await verifyPassword(
        parsed.data.password,
        account.passwordSalt,
        account.passwordHash,
      )
    : (await performDummyPasswordCheck(parsed.data.password), false);

  if (!account || !account.active || !validPassword) {
    const newlyBlocked = await recordLoginFailure(bucketKey);
    res
      .status(newlyBlocked ? 429 : 401)
      .json({
        error: newlyBlocked
          ? RATE_LIMIT_MESSAGE
          : "El usuario o la contraseña no son correctos.",
      });
    return;
  }

  await clearLoginFailures(bucketKey);
  const sessionToken = issueFamilySessionToken();
  await saveFamilySession(account.id, sessionToken);
  setFamilySessionCookie(req, res, sessionToken);
  res.json(
    LoginResponse.parse({
      user: publicIdentity({
        id: account.id,
        username: account.username,
        role: account.role as "admin" | "member",
      }),
    }),
  );
});

router.post("/auth/logout", requireSameOrigin, async (req, res): Promise<void> => {
  const token = req.cookies?.[FAMILY_SESSION_COOKIE];
  if (typeof token === "string") {
    await db
      .delete(familySessionsTable)
      .where(eq(familySessionsTable.tokenHash, sessionTokenHash(token)));
  }
  clearFamilySessionCookie(req, res);
  LogoutResponse.parse(undefined);
  res.status(204).send();
});

router.get("/auth/me", requireFamilyAuth, (req, res): void => {
  res.json(
    GetCurrentUserResponse.parse({
      id: res.locals.familyUser.id,
      username: res.locals.familyUser.username,
      role: res.locals.familyUser.role,
    }),
  );
});

export default router;
