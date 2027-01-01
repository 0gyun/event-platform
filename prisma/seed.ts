import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main() {
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;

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

  const slug = "spring-live-2027";
  const existing = await prisma.event.findUnique({ where: { slug } });
  if (existing) {
    await prisma.orderItem.deleteMany({
      where: { order: { eventId: existing.id } },
    });
    await prisma.order.deleteMany({ where: { eventId: existing.id } });
    await prisma.ticketType.deleteMany({ where: { eventId: existing.id } });
    await prisma.event.delete({ where: { id: existing.id } });
  }

  const event = await prisma.event.create({
    data: {
      slug,
      hostId: host.id,
      title: "봄밤 라이브: 작은 무대, 커다란 취향",
      description:
        "가까이에서 만나는 라이브 공연입니다. Partiful처럼 링크 하나로 초대하고, 티켓은 이 페이지에서 바로 구매할 수 있어요.\n\n입장은 공연 시작 30분 전부터 가능합니다.",
      startsAt: new Date(now.getTime() + 45 * day),
      endsAt: new Date(now.getTime() + 45 * day + 2 * 60 * 60 * 1000),
      venueName: "오프비트 홀",
      venueAddress: "서울특별시 마포구 예시로 123",
      posterUrl: "/posters/wave.svg",
      seatMode: "general",
      visibility: "public",
      status: "published",
      refundPolicyText:
        "공연 7일 전까지 전액 환불, 3일 전까지 50% 환불, 이후 환불 불가합니다. (가정 문구 — 회의에서 확정 예정)",
      ticketTypes: {
        create: [
          {
            name: "일반석",
            priceKrw: 30000,
            capacity: 50,
            salesStartAt: new Date(now.getTime() - day),
            salesEndAt: new Date(now.getTime() + 44 * day),
          },
          {
            name: "얼리버드 (매진 예시)",
            priceKrw: 20000,
            capacity: 0,
            salesStartAt: new Date(now.getTime() - day),
            salesEndAt: new Date(now.getTime() + 44 * day),
          },
          {
            name: "2차 오픈 (판매 예정 예시)",
            priceKrw: 35000,
            capacity: 30,
            salesStartAt: new Date(now.getTime() + 7 * day),
            salesEndAt: new Date(now.getTime() + 44 * day),
          },
        ],
      },
    },
    include: { ticketTypes: true },
  });

  console.log(`Seeded event /events/${event.slug}`);
  for (const t of event.ticketTypes) {
    console.log(`  ticket ${t.name}: ${t.id} capacity=${t.capacity} price=${t.priceKrw}`);
  }
  console.log("Dev users: host 010-0000-0000, buyer 010-0000-0001 (default), buyer2 010-0000-0002");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
