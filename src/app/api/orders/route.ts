import { getCurrentUser } from "@/lib/auth";
import { jsonError, unauthorized } from "@/lib/http";
import { createOrder, OrderError } from "@/lib/orders";


export async function POST(request: Request) {
  try {
    const user = await getCurrentUser(request);
    if (!user) return unauthorized();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new OrderError(400, "invalid_json", "request body must be JSON");
    }
    const b = (body ?? {}) as Record<string, unknown>;
    const itemsRaw = Array.isArray(b.items) ? b.items : [];
    const order = await createOrder(user.id, {
      eventSlug: b.event_slug as string,
      idempotencyKey: b.idempotency_key as string,
      items: itemsRaw.map((raw) => {
        const item = (raw ?? {}) as Record<string, unknown>;
        return {
          ticketTypeId: item.ticket_type_id as string,
          quantity: item.quantity as number,
        };
      }),
    });
    return Response.json(order, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}
