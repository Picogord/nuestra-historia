import {
  createHash,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import {
  db,
  familyAccountsTable,
  familyLoginAttemptsTable,
  familySessionsTable,
} from "@workspace/db";

export const FAMILY_SESSION_COOKIE = "family_session";
export const FAMILY_SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;
const PASSWORD_HASH_BYTES = 64;
const DUMMY_SALT = "nuestra-historia-invalid-account-salt";
const DUMMY_HASH = Buffer.alloc(PASSWORD_HASH_BYTES, 0);
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 5;

export type FamilyIdentity = {
  id: string;
  username: string;
  role: "admin" | "member";
};

function digestSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export function publicIdentity(account: FamilyIdentity): FamilyIdentity {
  return {
    id: account.id,
    username: account.username,
    role: account.role,
  };
}

export function hashPassword(password: string): Promise<{
  salt: string;
  hash: string;
}> {
  const salt = randomBytes(16).toString("hex");
  return derivePassword(password, salt).then((derived) => ({
    salt,
    hash: derived.toString("hex"),
  }));
}

function derivePassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(
      password,
      salt,
      PASSWORD_HASH_BYTES,
      { N: 1 << 14, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
      (error, derivedKey) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

export async function verifyPassword(
  password: string,
  salt: string,
  encodedHash: string,
): Promise<boolean> {
  try {
    const actual = await derivePassword(password, salt);
    const expected = Buffer.from(encodedHash, "hex");
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  } catch {
    return false;
  }
}

export async function performDummyPasswordCheck(
  password: string,
): Promise<void> {
  const actual = await derivePassword(password, DUMMY_SALT);
  timingSafeEqual(DUMMY_HASH, actual);
}

export function issueFamilySessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function sessionTokenHash(token: string): string {
  return digestSessionToken(token);
}

export function setFamilySessionCookie(
  req: Request,
  res: Response,
  token: string,
): void {
  res.cookie(FAMILY_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: req.secure,
    sameSite: "strict",
    path: "/",
    maxAge: FAMILY_SESSION_MAX_AGE_MS,
  });
}

export function clearFamilySessionCookie(req: Request, res: Response): void {
  res.clearCookie(FAMILY_SESSION_COOKIE, {
    httpOnly: true,
    secure: req.secure,
    sameSite: "strict",
    path: "/",
  });
}

export function createLoginAttemptKey(
  username: string,
  ipAddress: string,
): string | null {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) return null;
  return createHmac("sha256", sessionSecret)
    .update(`${normalizeUsername(username)}\n${ipAddress}`)
    .digest("hex");
}

export async function isLoginBlocked(bucketKey: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${bucketKey}, 0))`,
    );
    const [attempt] = await tx
      .select()
      .from(familyLoginAttemptsTable)
      .where(eq(familyLoginAttemptsTable.bucketKey, bucketKey))
      .limit(1);

    const now = new Date();
    if (!attempt) return false;
    if (attempt.blockedUntil && attempt.blockedUntil > now) return true;
    return false;
  });
}

export async function recordLoginFailure(bucketKey: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${bucketKey}, 0))`,
    );
    const [attempt] = await tx
      .select()
      .from(familyLoginAttemptsTable)
      .where(eq(familyLoginAttemptsTable.bucketKey, bucketKey))
      .limit(1);

    const now = new Date();
    if (!attempt || now.getTime() - attempt.windowStartedAt.getTime() > LOGIN_WINDOW_MS) {
      await tx
        .insert(familyLoginAttemptsTable)
        .values({
          bucketKey,
          windowStartedAt: now,
          failedCount: 1,
          blockedUntil: null,
        })
        .onConflictDoUpdate({
          target: familyLoginAttemptsTable.bucketKey,
          set: {
            windowStartedAt: now,
            failedCount: 1,
            blockedUntil: null,
          },
        });
      return false;
    }

    const failedCount = attempt.failedCount + 1;
    const blockedUntil =
      failedCount >= LOGIN_MAX_FAILURES
        ? new Date(now.getTime() + LOGIN_WINDOW_MS)
        : null;
    await tx
      .update(familyLoginAttemptsTable)
      .set({ failedCount, blockedUntil })
      .where(eq(familyLoginAttemptsTable.bucketKey, bucketKey));
    return Boolean(blockedUntil);
  });
}

export async function clearLoginFailures(bucketKey: string): Promise<void> {
  await db
    .delete(familyLoginAttemptsTable)
    .where(eq(familyLoginAttemptsTable.bucketKey, bucketKey));
}

export const requireFamilyAuth: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.[FAMILY_SESSION_COOKIE];
  if (typeof token !== "string" || token.length < 40 || token.length > 64) {
    clearFamilySessionCookie(req, res);
    res.status(401).json({ error: "Inicia sesión para continuar." });
    return;
  }

  const [record] = await db
    .select({
      id: familyAccountsTable.id,
      username: familyAccountsTable.username,
      role: familyAccountsTable.role,
    })
    .from(familySessionsTable)
    .innerJoin(
      familyAccountsTable,
      eq(familySessionsTable.accountId, familyAccountsTable.id),
    )
    .where(
      and(
        eq(familySessionsTable.tokenHash, digestSessionToken(token)),
        gt(familySessionsTable.expiresAt, new Date()),
        eq(familyAccountsTable.active, true),
      ),
    )
    .limit(1);

  if (!record) {
    clearFamilySessionCookie(req, res);
    res.status(401).json({ error: "Inicia sesión para continuar." });
    return;
  }

  res.locals.familyUser = {
    id: record.id,
    username: record.username,
    role: record.role as "admin" | "member",
  };
  next();
};

export const requireFamilyAdmin: RequestHandler = (req, res, next) => {
  if (res.locals.familyUser?.role !== "admin") {
    res.status(res.locals.familyUser ? 403 : 401).json({
      error: "Esta sección requiere permisos de administración.",
    });
    return;
  }
  next();
};

export const requireSameOrigin: RequestHandler = (req, res, next) => {
  const origin = req.get("origin");
  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0]?.trim();
  const requestHost = forwardedHost || req.get("host");

  if (!origin || !requestHost) {
    res.status(403).json({ error: "Solicitud no permitida." });
    return;
  }

  try {
    if (new URL(origin).host.toLowerCase() !== requestHost.toLowerCase()) {
      res.status(403).json({ error: "Solicitud no permitida." });
      return;
    }
  } catch {
    res.status(403).json({ error: "Solicitud no permitida." });
    return;
  }

  next();
}

export async function saveFamilySession(
  accountId: string,
  token: string,
): Promise<void> {
  await db
    .delete(familySessionsTable)
    .where(lt(familySessionsTable.expiresAt, new Date()));
  await db.insert(familySessionsTable).values({
    accountId,
    tokenHash: digestSessionToken(token),
    expiresAt: new Date(Date.now() + FAMILY_SESSION_MAX_AGE_MS),
  });
}
