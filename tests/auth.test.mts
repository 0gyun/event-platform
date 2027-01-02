// Phone OTP login + session tests. Runs against real PostgreSQL
// (see scripts/run-tests.mjs) and invokes the actual route handlers.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";

const { prisma } = await import("../src/lib/prisma");
const { POST: requestOtp } = await import("../src/app/api/auth/otp/request/route");
const { POST: verifyOtp } = await import("../src/app/api/auth/otp/verify/route");
const { GET: getMe, PATCH: patchMe } = await import("../src/app/api/auth/me/route");
const { POST: logout } = await import("../src/app/api/auth/logout/route");
const { POST: postOrder } = await import("../src/app/api/orders/route");
const { GET: getOrder } = await import("../src/app/api/orders/[orderId]/route");

const day = 24 * 60 * 60 * 1000;
let slug: string;
let ticketTypeId: string;

function jsonRequest(url: string, body: unknown, cookie?: string) {
  return new Request(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function requestCode(phone: string) {
  const res = await requestOtp(jsonRequest("http://test/api/auth/otp/request", { phone }));
  return { status: res.status, body: await res.json() };
}

async function login(phone: string) {
  const { status, body } = await requestCode(phone);
  assert.equal(status, 200);
  assert.match(body.dev_code, /^\d{6}$/);
  const res = await verifyOtp(
    jsonRequest("http://test/api/auth/otp/verify", { phone, code: body.dev_code }),
  );
  assert.equal(res.status, 200);
  const setCookie = res.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";")[0];
  assert.match(cookie, /^session_token=/);
  return { cookie, user: (await res.json()).user };
}

before(async () => {
  const now = new Date();
  slug = `auth-test-${randomUUID().slice(0, 8)}`;
  const host = await prisma.user.upsert({
    where: { phone: "010-0000-0000" },
    update: {},
    create: { phone: "010-0000-0000", name: "호스트" },
  });
  const event = await prisma.event.create({
    data: {
      slug,
      hostId: host.id,
      title: "인증 테스트 공연",
      description: "설명",
      startsAt: new Date(now.getTime() + 30 * day),
      endsAt: new Date(now.getTime() + 30 * day + 7200_000),
      venueName: "홀",
      venueAddress: "서울",
      status: "published",
      ticketTypes: {
        create: [
          { name: "일반석", priceKrw: 30000, capacity: 10, salesStartAt: new Date(now.getTime() - day), salesEndAt: new Date(now.getTime() + day) },
        ],
      },
    },
    include: { ticketTypes: true },
  });
  ticketTypeId = event.ticketTypes[0].id;
});

after(async () => {
  await prisma.$disconnect();
});

test("otp request validates phone and enforces cooldown", async () => {
  const bad = await requestCode("12345");
  assert.equal(bad.status, 400);
  const phone = "010-1111-0001";
  const first = await requestCode(phone);
  assert.equal(first.status, 200);
  const second = await requestCode(phone);
  assert.equal(second.status, 429);
  assert.equal(second.body.error.code, "otp_cooldown");
});

test("otp verify success creates user + session, me and name edit work", async () => {
  const { cookie, user } = await login("010-1111-0002");
  assert.equal(user.phone, "010-1111-0002");
  const me = await getMe(new Request("http://test/api/auth/me", { headers: { cookie } }));
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.id, user.id);

  const patched = await patchMe(
    new Request("http://test/api/auth/me", {
      method: "PATCH",
      headers: { "content-type": "application/json", cookie },
      body: JSON.stringify({ name: "새이름" }),
    }),
  );
  assert.equal(patched.status, 200);
  assert.equal((await patched.json()).user.name, "새이름");

  const out = await logout(jsonRequest("http://test/api/auth/logout", {}, cookie));
  assert.equal(out.status, 200);
  const meAfter = await getMe(new Request("http://test/api/auth/me", { headers: { cookie } }));
  assert.equal(meAfter.status, 401);
});

test("otp verify wrong code counts attempts and locks after max", async () => {
  const phone = "010-1111-0003";
  const { body } = await requestCode(phone);
  const wrong = body.dev_code === "000000" ? "111111" : "000000";
  for (let i = 0; i < 4; i++) {
    const res = await verifyOtp(jsonRequest("http://test/api/auth/otp/verify", { phone, code: wrong }));
    assert.equal(res.status, 400);
  }
  const fifth = await verifyOtp(jsonRequest("http://test/api/auth/otp/verify", { phone, code: wrong }));
  assert.equal(fifth.status, 429);
  // Even the correct code is rejected after lockout.
  const correct = await verifyOtp(
    jsonRequest("http://test/api/auth/otp/verify", { phone, code: body.dev_code }),
  );
  assert.notEqual(correct.status, 200);
});

test("otp verify rejects expired code", async () => {
  const phone = "010-1111-0004";
  const { body } = await requestCode(phone);
  await prisma.otpCode.updateMany({
    where: { phone, consumedAt: null },
    data: { expiresAt: new Date(Date.now() - 1000) },
  });
  const res = await verifyOtp(
    jsonRequest("http://test/api/auth/otp/verify", { phone, code: body.dev_code }),
  );
  assert.equal(res.status, 400);
  assert.equal((await res.json()).error.code, "otp_expired");
});

test("session user order is linked; other session gets 404", async () => {
  const a = await login("010-1111-0005");
  const b = await login("010-1111-0006");
  const res = await postOrder(
    jsonRequest(
      "http://test/api/orders",
      {
        event_slug: slug,
        idempotency_key: randomUUID(),
        items: [{ ticket_type_id: ticketTypeId, quantity: 1 }],
      },
      a.cookie,
    ),
  );
  assert.equal(res.status, 201);
  const order = await res.json();
  const stored = await prisma.order.findUnique({ where: { id: order.order_id } });
  assert.equal(stored?.userId, a.user.id);

  const mine = await getOrder(
    new Request("http://test/api/orders/x", { headers: { cookie: a.cookie } }),
    { params: Promise.resolve({ orderId: order.order_id }) },
  );
  assert.equal(mine.status, 200);
  const others = await getOrder(
    new Request("http://test/api/orders/x", { headers: { cookie: b.cookie } }),
    { params: Promise.resolve({ orderId: order.order_id }) },
  );
  assert.equal(others.status, 404);
});
