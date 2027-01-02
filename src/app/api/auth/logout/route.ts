import { clearedSessionCookieHeader, deleteSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";

export async function POST(request: Request) {
  try {
    await deleteSession(request);
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": clearedSessionCookieHeader() } },
    );
  } catch (error) {
    return jsonError(error);
  }
}
