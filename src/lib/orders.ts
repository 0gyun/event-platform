import { Prisma } from "@prisma/client";
import { config } from "./config";
import { prisma } from "./prisma";

export class OrderError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export interface CreateOrderInput {
  eventSlug: string;
  items: { ticketTypeId: string; quantity: number }[];
  idempotencyKey: string;
}

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: { include: { ticketType: true } }; event: true };
}>;

export function serializeOrder(order: OrderWithItems) {
  return {
    order_id: order.id,
    status: order.status,
    total_krw: order.totalKrw,
    hold_expires_at: order.holdExpiresAt.toISOString(),
    event: { slug: order.event.slug, title: order.event.title },
    items: order.items.map((item) => ({
      ticket_type_id: item.ticketTypeId,
      name: item.ticketType.name,
      quantity: item.quantity,
      unit_price_krw: item.unitPriceKrw,
    })),
    created_at: order.createdAt.toISOString(),
  };
}

const orderInclude = {
  items: { include: { ticketType: true } },
  event: true,
} as const;

/** Display status: a held order past its deadline reads as expired. */
export function effectiveOrderStatus(order: { status: string; holdExpiresAt: Date }): string {
  return order.status === "held" && order.holdExpiresAt.getTime() < Date.now()
    ? "expired"
    : order.status;
}

/** Reserved quantity per ticket type: paid + unexpired held. */
async function reservedByTicketType(
  tx: Prisma.TransactionClient,
  ticketTypeIds: string[],
  now: Date,
): Promise<Map<string, number>> {
  const rows = await tx.$queryRaw<{ ticket_type_id: string; reserved: bigint }[]>`
    SELECT oi.ticket_type_id, COALESCE(SUM(oi.quantity), 0)::bigint AS reserved
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE oi.ticket_type_id IN (${Prisma.join(ticketTypeIds)})
      AND (o.status = 'paid' OR (o.status = 'held' AND o.hold_expires_at > ${now}))
    GROUP BY oi.ticket_type_id
  `;
  return new Map(rows.map((r) => [r.ticket_type_id, Number(r.reserved)]));
}

export async function getEventBySlug(slug: string) {
  const event = await prisma.event.findUnique({
    where: { slug },
    include: { host: true, ticketTypes: { orderBy: { createdAt: "asc" } } },
  });
  if (!event) return null;

  const now = new Date();
  const reserved =
    event.ticketTypes.length > 0
      ? await reservedByTicketType(
          prisma as unknown as Prisma.TransactionClient,
          event.ticketTypes.map((t) => t.id),
          now,
        )
      : new Map<string, number>();

  return {
    slug: event.slug,
    title: event.title,
    description: event.description,
    starts_at: event.startsAt.toISOString(),
    ends_at: event.endsAt.toISOString(),
    venue_name: event.venueName,
    venue_address: event.venueAddress,
    poster_url: event.posterUrl,
    seat_mode: event.seatMode,
    visibility: event.visibility,
    status: event.status,
    refund_policy_text: event.refundPolicyText,
    host: { name: event.host.name },
    ticket_types: event.ticketTypes.map((t) => {
      const remaining = Math.max(0, t.capacity - (reserved.get(t.id) ?? 0));
      const inSalesWindow = now >= t.salesStartAt && now <= t.salesEndAt;
      return {
        id: t.id,
        name: t.name,
        price_krw: t.priceKrw,
        capacity: t.capacity,
        remaining,
        sales_start_at: t.salesStartAt.toISOString(),
        sales_end_at: t.salesEndAt.toISOString(),
        on_sale: event.status === "published" && inSalesWindow && remaining > 0,
        sales_state:
          event.status !== "published"
            ? "not_published"
            : now < t.salesStartAt
              ? "upcoming"
              : now > t.salesEndAt
                ? "ended"
                : remaining <= 0
                  ? "sold_out"
                  : "on_sale",
      };
    }),
  };
}

function validateInput(input: CreateOrderInput) {
  if (!input.eventSlug || typeof input.eventSlug !== "string") {
    throw new OrderError(400, "invalid_event_slug", "event_slug is required");
  }
  if (!input.idempotencyKey || typeof input.idempotencyKey !== "string") {
    throw new OrderError(400, "invalid_idempotency_key", "idempotency_key is required");
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new OrderError(400, "empty_items", "items must not be empty");
  }
  const seen = new Set<string>();
  for (const item of input.items) {
    if (!item.ticketTypeId || typeof item.ticketTypeId !== "string") {
      throw new OrderError(400, "invalid_ticket_type", "ticket_type_id is required");
    }
    if (seen.has(item.ticketTypeId)) {
      throw new OrderError(400, "duplicate_ticket_type", "duplicate ticket_type_id in items");
    }
    seen.add(item.ticketTypeId);
    if (!Number.isInteger(item.quantity) || item.quantity < 1) {
      throw new OrderError(400, "invalid_quantity", "quantity must be a positive integer");
    }
    if (item.quantity > config.maxQuantityPerType) {
      throw new OrderError(
        400,
        "quantity_over_limit",
        `quantity exceeds max ${config.maxQuantityPerType} per ticket type`,
      );
    }
  }
}

export async function createOrder(userId: string, input: CreateOrderInput) {
  validateInput(input);
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: orderInclude,
      });
      if (existing) {
        if (existing.userId !== userId) {
          throw new OrderError(409, "idempotency_conflict", "idempotency_key already used");
        }
        return serializeOrder(existing);
      }

      const event = await tx.event.findUnique({ where: { slug: input.eventSlug } });
      if (!event) throw new OrderError(404, "event_not_found", "event not found");
      if (event.status !== "published") {
        throw new OrderError(409, "event_not_on_sale", "event is not published");
      }

      const ticketTypeIds = input.items.map((i) => i.ticketTypeId).sort();
      // Lock ticket type rows (sorted to avoid deadlocks) so concurrent
      // orders for the same inventory serialize here.
      const locked = await tx.$queryRaw<
        {
          id: string;
          event_id: string;
          name: string;
          price_krw: number;
          capacity: number;
          sales_start_at: Date;
          sales_end_at: Date;
        }[]
      >`
        SELECT id, event_id, name, price_krw, capacity, sales_start_at, sales_end_at
        FROM ticket_types
        WHERE id IN (${Prisma.join(ticketTypeIds)})
        ORDER BY id
        FOR UPDATE
      `;
      if (locked.length !== ticketTypeIds.length) {
        throw new OrderError(400, "invalid_ticket_type", "unknown ticket_type_id");
      }
      const byId = new Map(locked.map((t) => [t.id, t]));
      const now = new Date();

      for (const item of input.items) {
        const ticket = byId.get(item.ticketTypeId)!;
        if (ticket.event_id !== event.id) {
          throw new OrderError(
            400,
            "ticket_type_event_mismatch",
            "ticket_type_id belongs to another event",
          );
        }
        if (now < ticket.sales_start_at || now > ticket.sales_end_at) {
          throw new OrderError(409, "ticket_not_on_sale", "ticket is outside its sales window", {
            ticket_type_id: ticket.id,
            sales_start_at: ticket.sales_start_at.toISOString(),
            sales_end_at: ticket.sales_end_at.toISOString(),
          });
        }
      }

      const reserved = await reservedByTicketType(tx, ticketTypeIds, now);
      const shortages = input.items
        .map((item) => {
          const ticket = byId.get(item.ticketTypeId)!;
          const remaining = ticket.capacity - (reserved.get(ticket.id) ?? 0);
          return { ticket, remaining, requested: item.quantity };
        })
        .filter((s) => s.remaining < s.requested);
      if (shortages.length > 0) {
        throw new OrderError(409, "insufficient_stock", "not enough remaining tickets", {
          shortages: shortages.map((s) => ({
            ticket_type_id: s.ticket.id,
            name: s.ticket.name,
            remaining: Math.max(0, s.remaining),
            requested: s.requested,
          })),
        });
      }

      const totalKrw = input.items.reduce(
        (sum, item) => sum + byId.get(item.ticketTypeId)!.price_krw * item.quantity,
        0,
      );
      const order = await tx.order.create({
        data: {
          userId,
          eventId: event.id,
          status: "held",
          totalKrw,
          holdExpiresAt: new Date(now.getTime() + config.holdMinutes * 60_000),
          idempotencyKey: input.idempotencyKey,
          items: {
            create: input.items.map((item) => ({
              ticketTypeId: item.ticketTypeId,
              quantity: item.quantity,
              unitPriceKrw: byId.get(item.ticketTypeId)!.price_krw,
            })),
          },
        },
        include: orderInclude,
      });
      return serializeOrder(order);
    });
  } catch (error) {
    // Concurrent request with the same idempotency key won the insert race.
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: orderInclude,
      });
      if (existing && existing.userId === userId) return serializeOrder(existing);
      if (existing) {
        throw new OrderError(409, "idempotency_conflict", "idempotency_key already used");
      }
    }
    throw error;
  }
}

/** Lazy expiry: a held order past its deadline transitions to expired. */
async function expireIfNeeded(order: OrderWithItems): Promise<OrderWithItems> {
  if (order.status === "held" && order.holdExpiresAt <= new Date()) {
    return prisma.order.update({
      where: { id: order.id },
      data: { status: "expired" },
      include: orderInclude,
    });
  }
  return order;
}

export async function getOrderForUser(userId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
  if (!order || order.userId !== userId) return null;
  return serializeOrder(await expireIfNeeded(order));
}

export async function cancelHold(userId: string, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: orderInclude,
  });
  if (!order || order.userId !== userId) return null;
  const current = await expireIfNeeded(order);
  if (current.status === "paid") {
    throw new OrderError(409, "cannot_cancel_paid", "paid orders cannot cancel-hold; use refund flow");
  }
  if (current.status !== "held") return serializeOrder(current);
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: "cancelled" },
    include: orderInclude,
  });
  return serializeOrder(updated);
}
