import { AuthError, sessionCookieHeader, verifyOtp } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AuthError(400, "invalid_json", "request body must be JSON");
    }
    const b = (body ?? {}) as Record<string, unknown>;
    const { user, token, expiresAt } = await verifyOtp(b.phone, b.code);
    return Response.json(
      { user: { id: user.id, phone: user.phone, name: user.name } },
      { headers: { "set-cookie": sessionCookieHeader(token, expiresAt) } },
    );
  } catch (error) {
    return jsonError(error);
  }
}
