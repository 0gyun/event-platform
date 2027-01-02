import { AuthError, getSessionUser } from "@/lib/auth";
import { jsonError, unauthorized } from "@/lib/http";
import { prisma } from "@/lib/prisma";

// Real session only: the dev seed-user fallback does not count as logged in.
export async function GET(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user) return unauthorized();
    return Response.json({
      user: { id: user.id, phone: user.phone, name: user.name },
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getSessionUser(request);
    if (!user) return unauthorized();
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AuthError(400, "invalid_json", "request body must be JSON");
    }
    const b = (body ?? {}) as Record<string, unknown>;
    const name = typeof b.name === "string" ? b.name.trim() : "";
    if (!name || name.length > 50) {
      throw new AuthError(400, "invalid_name", "이름을 입력해 주세요.");
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { name },
    });
    return Response.json({
      user: { id: updated.id, phone: updated.phone, name: updated.name },
    });
  } catch (error) {
    return jsonError(error);
  }
}
