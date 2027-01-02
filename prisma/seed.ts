import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { demoDate, events as mockEvents } from "../src/data/events";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const day = 24 * 60 * 60 * 1000;
const REFUND_POLICY_TEXT =
  "공연 7일 전까지 전액 환불, 3일 전까지 50% 환불, 이후 환불 불가합니다. (가정 문구 — 회의에서 확정 예정)";

// 모든 seed 공연에 동일하게 적용하는 티켓 구성.
// 일반석 30,000원 정원 50(판매 중), 얼리버드 20,000원 정원 0(매진 예시),
// 2차 오픈 35,000원 정원 30(판매 예정 예시).
function ticketTypes(now: Date, startsAt: Date) {
  const salesEndAt = new Date(startsAt.getTime() - day);
  return [
    {
      name: "일반석",
      priceKrw: 30000,
      capacity: 50,
      salesStartAt: new Date(now.getTime() - day),
      salesEndAt,
    },
    {
      name: "얼리버드 (매진 예시)",
      priceKrw: 20000,
      capacity: 0,
      salesStartAt: new Date(now.getTime() - day),
      salesEndAt,
    },
    {
      name: "2차 오픈 (판매 예정 예시)",
      priceKrw: 35000,
      capacity: 30,
      salesStartAt: new Date(now.getTime() + 7 * day),
      salesEndAt,
    },
  ];
}

// seed 재실행 시 해당 공연과 그 주문·티켓을 지우고 새로 만든다.
async function deleteEventBySlug(slug: string) {
  const existing = await prisma.event.findUnique({ where: { slug } });
  if (!existing) return;
  await prisma.orderItem.deleteMany({
    where: { order: { eventId: existing.id } },
  });
  await prisma.order.deleteMany({ where: { eventId: existing.id } });
  await prisma.ticketType.deleteMany({ where: { eventId: existing.id } });
  await prisma.event.delete({ where: { id: existing.id } });
}

async function main() {
  const now = new Date();

  const host = await prisma.user.upsert({
    where: { phone: "010-0000-0000" },
    update: { name: "오프비트 호스트" },
    create: { phone: "010-0000-0000", name: "오프비트 호스트" },
  });
  await prisma.user.upsert({
    where: { phone: "010-0000-0001" },
    update: { name: "김관객" },
    create: { phone: "010-0000-0001", name: "김관객" },
  });
  await prisma.user.upsert({
    where: { phone: "010-0000-0002" },
    update: { name: "이관객" },
    create: { phone: "010-0000-0002", name: "이관객" },
  });

  // 대표 seed 공연 (기존 유지)
  const springSlug = "spring-live-2027";
  await deleteEventBySlug(springSlug);
  const springStartsAt = new Date(now.getTime() + 45 * day);
  const spring = await prisma.event.create({
    data: {
      slug: springSlug,
      hostId: host.id,
      title: "봄밤 라이브: 작은 무대, 커다란 취향",
      description:
        "가까이에서 만나는 라이브 공연입니다. Partiful처럼 링크 하나로 초대하고, 티켓은 이 페이지에서 바로 구매할 수 있어요.\n\n입장은 공연 시작 30분 전부터 가능합니다.",
      startsAt: springStartsAt,
      endsAt: new Date(springStartsAt.getTime() + 2 * 60 * 60 * 1000),
      venueName: "오프비트 홀",
      venueAddress: "서울특별시 마포구 예시로 123",
      posterUrl: "/posters/wave.svg",
      seatMode: "general",
      visibility: "public",
      status: "published",
      refundPolicyText: REFUND_POLICY_TEXT,
      ticketTypes: { create: ticketTypes(now, springStartsAt) },
    },
    include: { ticketTypes: true },
  });
  console.log(`Seeded event /events/${spring.slug}`);
  for (const t of spring.ticketTypes) {
    console.log(`  ticket ${t.name}: ${t.id} capacity=${t.capacity} price=${t.priceKrw}`);
  }

  // 메인 페이지 목업 이벤트 12건: 목업 id를 그대로 slug로 써서
  // 카드 링크(/events/<id>)가 구매 페이지로 연결되게 한다.
  // 날짜는 목업 기준일(demoDate) 대비 간격을 유지하되 실행 시점 기준
  // 30일 뒤부터 시작하도록 옮겨 항상 판매 중 상태가 되게 한다.
  const demoBase = new Date(`${demoDate}T00:00:00+09:00`).getTime();
  for (const mock of mockEvents) {
    await deleteEventBySlug(mock.id);
    const offset = new Date(mock.startsAt).getTime() - demoBase;
    const startsAt = new Date(now.getTime() + 30 * day + offset);
    const event = await prisma.event.create({
      data: {
        slug: mock.id,
        hostId: host.id,
        title: mock.title,
        description: `${mock.artist}\n\n${mock.blurb}`,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
        venueName: mock.venue,
        venueAddress: `${mock.city} ${mock.venue}`,
        posterUrl: mock.poster,
        seatMode: "general",
        visibility: "public",
        status: "published",
        refundPolicyText: REFUND_POLICY_TEXT,
        ticketTypes: { create: ticketTypes(now, startsAt) },
      },
    });
    console.log(`Seeded event /events/${event.slug} (${event.title})`);
  }

  console.log("Dev users: host 010-0000-0000, buyer 010-0000-0001 (default), buyer2 010-0000-0002");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
