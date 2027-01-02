import { AuthError, requestOtp } from "@/lib/auth";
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
    const result = await requestOtp(b.phone);
    return Response.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
