import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { config } from "./config";
import { prisma } from "./prisma";
import { sendOtpSms } from "./sms";

// Phone OTP login with DB-backed sessions.
// - OTP codes: 6 digits, stored only as a salted hash, 5-minute expiry,
//   resend cooldown, limited verify attempts.
// - Session: random token in an httpOnly cookie; only its SHA-256 hash is
//   stored in the sessions table.
// - Dev fallback (assumption A3): seed user via `x-dev-user-phone` header /
//   `dev_user_phone` cookie / DEV_USER_PHONE. A real session always wins.
//   Disabled in production unless ALLOW_DEV_AUTH=1.

export const SESSION_COOKIE = "session_token";

export class AuthError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

/** Normalize to 010-0000-0000 form. Returns null when not a Korean mobile. */
export function normalizePhone(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("82")) digits = `0${digits.slice(2)}`;
  if (!/^01[016789]\d{7,8}$/.test(digits)) return null;
  return digits.length === 11
    ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
    : `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
}

function hashOtp(phone: string, code: string): string {
  const pepper = process.env.OTP_PEPPER ?? "dev-otp-pepper";
  return createHash("sha256").update(`${phone}:${code}:${pepper}`).digest("hex");
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function requestOtp(rawPhone: unknown) {
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    throw new AuthError(400, "invalid_phone", "전화번호 형식이 올바르지 않습니다.");
  }
  const now = new Date();
  const latest = await prisma.otpCode.findFirst({
    where: { phone },
    orderBy: { createdAt: "desc" },
  });
  if (latest) {
    const elapsed = (now.getTime() - latest.createdAt.getTime()) / 1000;
    const remaining = Math.ceil(config.otpResendCooldownSeconds - elapsed);
    if (remaining > 0) {
      throw new AuthError(429, "otp_cooldown", "잠시 후 다시 시도해 주세요.", {
        retry_after_seconds: remaining,
      });
    }
  }
  await prisma.otpCode.updateMany({
    where: { phone, consumedAt: null },
    data: { consumedAt: now },
  });
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(now.getTime() + config.otpExpiryMinutes * 60_000);
  await prisma.otpCode.create({
    data: { phone, codeHash: hashOtp(phone, code), expiresAt },
  });
  await sendOtpSms(phone, code);
  return {
    phone,
    expires_at: expiresAt.toISOString(),
    resend_after_seconds: config.otpResendCooldownSeconds,
    // Dev only: lets the login page show the code without a real phone.
    // config.showDevOtpCode is false in production, unconditionally.
    ...(config.showDevOtpCode ? { dev_code: code } : {}),
  };
}

export async function verifyOtp(rawPhone: unknown, rawCode: unknown) {
  const phone = normalizePhone(rawPhone);
  if (!phone) {
    throw new AuthError(400, "invalid_phone", "전화번호 형식이 올바르지 않습니다.");
  }
  const code = typeof rawCode === "string" ? rawCode.trim() : "";
  if (!/^\d{6}$/.test(code)) {
    throw new AuthError(400, "invalid_code", "인증번호 6자리를 입력해 주세요.");
  }
  const record = await prisma.otpCode.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: "desc" },
  });
  if (!record) {
    throw new AuthError(400, "otp_not_found", "인증번호를 먼저 요청해 주세요.");
  }
  if (record.expiresAt.getTime() < Date.now()) {
    await prisma.otpCode.update({
      where: { id: record.id },
      data: { consumedAt: new Date() },
    });
    throw new AuthError(400, "otp_expired", "인증번호가 만료됐습니다. 다시 요청해 주세요.");
  }
  if (record.attempts >= config.otpMaxAttempts) {
    throw new AuthError(429, "otp_attempts_exceeded", "시도 횟수를 초과했습니다. 인증번호를 다시 요청해 주세요.");
  }
  const expected = Buffer.from(record.codeHash, "hex");
  const actual = Buffer.from(hashOtp(phone, code), "hex");
  if (!timingSafeEqual(expected, actual)) {
    const updated = await prisma.otpCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });
    if (updated.attempts >= config.otpMaxAttempts) {
      await prisma.otpCode.update({
        where: { id: record.id },
        data: { consumedAt: new Date() },
      });
      throw new AuthError(429, "otp_attempts_exceeded", "시도 횟수를 초과했습니다. 인증번호를 다시 요청해 주세요.");
    }
    throw new AuthError(400, "otp_mismatch", "인증번호가 일치하지 않습니다.", {
      attempts_left: config.otpMaxAttempts - updated.attempts,
    });
  }
  await prisma.otpCode.update({
    where: { id: record.id },
    data: { consumedAt: new Date() },
  });
  const user = await prisma.user.upsert({
    where: { phone },
    update: {},
    create: { phone, name: "게스트" },
  });
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + config.sessionDays * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId: user.id, expiresAt },
  });
  return { user, token, expiresAt };
}

export function sessionCookieHeader(token: string, expiresAt: Date): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Expires=${expiresAt.toUTCString()}${secure}`;
}

export function clearedSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}

function cookieValue(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

async function userForToken(token: string | null) {
  if (!token) return null;
  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt.getTime() < Date.now()) return null;
  return session.user;
}

export async function getSessionUser(request?: Request) {
  const token = request
    ? cookieValue(request.headers.get("cookie"), SESSION_COOKIE)
    : null;
  return userForToken(token);
}

export async function getSessionUserFromCookies() {
  const { cookies } = await import("next/headers");
  const store = await cookies();
  return userForToken(store.get(SESSION_COOKIE)?.value ?? null);
}

export async function deleteSession(request: Request) {
  const token = cookieValue(request.headers.get("cookie"), SESSION_COOKIE);
  if (!token) return;
  await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
}

async function getDevUser(request?: Request) {
  if (!config.allowDevAuth) return null;
  let phone: string | null = null;
  if (request) {
    phone = request.headers.get("x-dev-user-phone");
    if (!phone) {
      phone = cookieValue(request.headers.get("cookie"), "dev_user_phone");
    }
  }
  phone = phone ?? config.defaultDevUserPhone;
  return prisma.user.findUnique({ where: { phone } });
}

/** Real session first, dev seed user as fallback (development only). */
export async function getCurrentUser(request?: Request) {
  return (await getSessionUser(request)) ?? (await getDevUser(request));
}

export async function getCurrentUserFromCookies() {
  const sessionUser = await getSessionUserFromCookies();
  if (sessionUser) return sessionUser;
  if (!config.allowDevAuth) return null;
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const phone = store.get("dev_user_phone")?.value ?? config.defaultDevUserPhone;
  return prisma.user.findUnique({ where: { phone } });
}
