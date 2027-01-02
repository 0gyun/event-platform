import { config } from "./config";
import { prisma } from "./prisma";

// Assumption A3: phone OTP login is a later slice. For development the
// current user is a seed user selected by, in order:
//   1. `x-dev-user-phone` request header (API/tests)
//   2. `dev_user_phone` cookie (browser)
//   3. DEV_USER_PHONE env / default seed buyer 010-0000-0001
// Disabled in production unless ALLOW_DEV_AUTH=1.

export async function getCurrentUser(request?: Request) {
  if (!config.allowDevAuth) return null;
  let phone: string | null = null;
  if (request) {
    phone = request.headers.get("x-dev-user-phone");
    if (!phone) {
      const cookie = request.headers.get("cookie") ?? "";
      const match = cookie.match(/(?:^|;\s*)dev_user_phone=([^;]+)/);
      if (match) phone = decodeURIComponent(match[1]);
    }
  }
  phone = phone ?? config.defaultDevUserPhone;
  return prisma.user.findUnique({ where: { phone } });
}

export async function getCurrentUserFromCookies() {
  if (!config.allowDevAuth) return null;
  const { cookies } = await import("next/headers");
  const store = await cookies();
  const phone = store.get("dev_user_phone")?.value ?? config.defaultDevUserPhone;
  return prisma.user.findUnique({ where: { phone } });
}
