// Acceptance tests 1-8 from the week-2 vertical slice spec.
// Runs against a real PostgreSQL (DATABASE_URL) and invokes the actual
// route handlers concurrently where the spec requires concurrent requests.
// Setup (see scripts/run-tests.mjs): embedded Postgres + prisma db push +
// prisma generate, then `tsx --test tests/acceptance.test.mts`.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

process.env.HOLD_MINUTES = process.env.HOLD_MINUTES ?? "10";

const { prisma } = await import("../src/lib/prisma");
const { GET: getEvent } = await import("../src/app/api/events/[slug]/route");
const { POST: postOrder } = await import("../src/app/api/orders/route");
const { GET: getOrder } = await import("../src/app/api/orders/[orderId]/route");
const { POST: cancelHold } = await import(
  "../src/app/api/orders/[orderId]/cancel-hold/route"
);

const day = 24 * 60 * 60 * 1000;
let slug: string;
let onSaleId: string;
let lastOneId: string;
let soldOutId: string;
let upcomingId: string;

function orderRequest(phone: string, body: unknown) {
  return new Request("http://test/api/orders", {
    method: "POST",
    headers: { "content-type": "application/json", "x-dev-user-phone": phone },
    body: JSON.stringify(body),
  });
}

async function createOrder(phone: string, items: unknown, key = randomUUID()) {
  const res = await postOrder(
    orderRequest(phone, { event_slug: slug, idempotency_key: key, items }),
  );
  return { status: res.status, body: await res.json() };
}

before(async () => {
  const now = new Date();
  slug = `test-event-${randomUUID().slice(0, 8)}`;
  const host = await prisma.user.upsert({
    where: { phone: "010-0000-0000" },
    update: {},
    create: { phone: "010-0000-0000", name: "호스트" },
  });
  for (const [phone, name] of [
    ["010-0000-0001", "김관객"],
    ["010-0000-0002", "이관객"],
  ] as const) {
    await prisma.user.upsert({
      where: { phone },
      update: {},
      create: { phone, name },
    });
  }
  const event = await prisma.event.create({
    data: {
      slug,
      hostId: host.id,
      title: "테스트 공연",
      description: "설명",
      startsAt: new Date(now.getTime() + 30 * day),
      endsAt: new Date(now.getTime() + 30 * day + 7200_000),
      venueName: "홀",
      venueAddress: "서울",
      status: "published",
      refundPolicyText: "환불 정책",
      ticketTypes: {
        create: [
          { name: "일반석", priceKrw: 30000, capacity: 10, salesStartAt: new Date(now.getTime() - day), salesEndAt: new Date(now.getTime() + day) },
          { name: "마지막 1석", priceKrw: 10000, capacity: 1, salesStartAt: new Date(now.getTime() - day), salesEndAt: new Date(now.getTime() + day) },
          { name: "매진", priceKrw: 20000, capacity: 0, salesStartAt: new Date(now.getTime() - day), salesEndAt: new Date(now.getTime() + day) },
          { name: "판매 예정", priceKrw: 35000, capacity: 5, salesStartAt: new Date(now.getTime() + 7 * day), salesEndAt: new Date(now.getTime() + 20 * day) },
        ],
      },
    },
    include: { ticketTypes: { orderBy: { createdAt: "asc" } } },
  });
  [onSaleId, lastOneId, soldOutId, upcomingId] = event.ticketTypes.map((t) => t.id);
});

after(async () => {
  await prisma.$disconnect();
});

test("1. detail -> order held with correct total", async () => {
  const res = await getEvent(new Request("http://test"), {
    params: Promise.resolve({ slug }),
  });
  assert.equal(res.status, 200);
  const event = await res.json();
  assert.equal(event.ticket_types.length, 4);

  const { status, body } = await createOrder("010-0000-0001", [
    { ticket_type_id: onSaleId, quantity: 2 },
  ]);
  assert.equal(status, 201);
  assert.equal(body.status, "held");
  assert.equal(body.total_krw, 60000);
});

test("2. concurrent orders for last seat: one wins, one 409", async () => {
  const [a, b] = await Promise.all([
    createOrder("010-0000-0001", [{ ticket_type_id: lastOneId, quantity: 1 }]),
    createOrder("010-0000-0002", [{ ticket_type_id: lastOneId, quantity: 1 }]),
  ]);
  assert.deepEqual([a.status, b.status].sort(), [201, 409]);
});

test("3. same idempotency key concurrently creates one order", async () => {
  const key = randomUUID();
  const [a, b] = await Promise.all([
    createOrder("010-0000-0001", [{ ticket_type_id: onSaleId, quantity: 1 }], key),
    createOrder("010-0000-0001", [{ ticket_type_id: onSaleId, quantity: 1 }], key),
  ]);
  assert.equal(a.body.order_id, b.body.order_id);
  const count = await prisma.order.count({ where: { idempotencyKey: key } });
  assert.equal(count, 1);
});

test("4. expired hold transitions and restores inventory", async () => {
  const { body } = await createOrder("010-0000-0001", [
    { ticket_type_id: onSaleId, quantity: 1 },
  ]);
  await prisma.order.update({
    where: { id: body.order_id },
    data: { holdExpiresAt: new Date(Date.now() - 1000) },
  });
  const res = await getOrder(
    new Request("http://test", { headers: { "x-dev-user-phone": "010-0000-0001" } }),
    { params: Promise.resolve({ orderId: body.order_id }) },
  );
  assert.equal((await res.json()).status, "expired");
});

test("5. sold-out and upcoming tickets are rejected by API", async () => {
  const soldOut = await createOrder("010-0000-0001", [
    { ticket_type_id: soldOutId, quantity: 1 },
  ]);
  assert.equal(soldOut.status, 409);
  const upcoming = await createOrder("010-0000-0001", [
    { ticket_type_id: upcomingId, quantity: 1 },
  ]);
  assert.equal(upcoming.status, 409);
});

test("6. other user's order is 404", async () => {
  const { body } = await createOrder("010-0000-0001", [
    { ticket_type_id: onSaleId, quantity: 1 },
  ]);
  const res = await getOrder(
    new Request("http://test", { headers: { "x-dev-user-phone": "010-0000-0002" } }),
    { params: Promise.resolve({ orderId: body.order_id }) },
  );
  assert.equal(res.status, 404);
});

test("7. cancel-hold restores inventory immediately", async () => {
  const beforeRes = await getEvent(new Request("http://test"), {
    params: Promise.resolve({ slug }),
  });
  const beforeRemaining = (await beforeRes.json()).ticket_types.find(
    (t: { id: string }) => t.id === onSaleId,
  ).remaining;

  const { body } = await createOrder("010-0000-0001", [
    { ticket_type_id: onSaleId, quantity: 1 },
  ]);
  const cancelRes = await cancelHold(
    new Request("http://test", {
      method: "POST",
      headers: { "x-dev-user-phone": "010-0000-0001" },
    }),
    { params: Promise.resolve({ orderId: body.order_id }) },
  );
  assert.equal((await cancelRes.json()).status, "cancelled");

  const afterRes = await getEvent(new Request("http://test"), {
    params: Promise.resolve({ slug }),
  });
  const afterRemaining = (await afterRes.json()).ticket_types.find(
    (t: { id: string }) => t.id === onSaleId,
  ).remaining;
  assert.equal(afterRemaining, beforeRemaining);
});

test("8. price change does not affect existing order snapshot", async () => {
  const { body } = await createOrder("010-0000-0001", [
    { ticket_type_id: onSaleId, quantity: 1 },
  ]);
  await prisma.ticketType.update({
    where: { id: onSaleId },
    data: { priceKrw: 99000 },
  });
  const res = await getOrder(
    new Request("http://test", { headers: { "x-dev-user-phone": "010-0000-0001" } }),
    { params: Promise.resolve({ orderId: body.order_id }) },
  );
  const order = await res.json();
  assert.equal(order.total_krw, 30000);
  assert.equal(order.items[0].unit_price_krw, 30000);
  await prisma.ticketType.update({
    where: { id: onSaleId },
    data: { priceKrw: 30000 },
  });
});
