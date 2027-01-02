import Link from "next/link";
import { redirect } from "next/navigation";
import { LogoutButton, ProfileEditor } from "@/components/my-page-actions";
import { getSessionUserFromCookies } from "@/lib/auth";
import { effectiveOrderStatus } from "@/lib/orders";
import { prisma } from "@/lib/prisma";

export const instant = false;

const statusLabel: Record<string, string> = {
  held: "선점 중 (결제 대기)",
  paid: "결제 완료",
  expired: "선점 만료",
  cancelled: "취소됨",
  refunded: "환불됨",
  payment_failed: "결제 실패",
};

function dateLabel(d: Date) {
  return d.toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function MyPage() {
  const user = await getSessionUserFromCookies();
  if (!user) redirect("/login");

  const [hosted, orders] = await Promise.all([
    prisma.event.findMany({
      where: { hostId: user.id },
      orderBy: { startsAt: "asc" },
      include: { ticketTypes: true },
    }),
    prisma.order.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { event: true, items: { include: { ticketType: true } } },
    }),
  ]);

  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex items-center gap-4">
        <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ffe3d9] text-2xl font-black">
          {user.name.slice(0, 1)}
        </span>
        <div>
          <h1 className="text-3xl font-black tracking-tight">{user.name}</h1>
          <p className="text-neutral-500">{user.phone}</p>
        </div>
        <div className="ml-auto">
          <LogoutButton />
        </div>
      </div>

      <section className="mt-8 rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-black">프로필</h2>
        <div className="mt-4">
          <ProfileEditor initialName={user.name} phone={user.phone} />
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">내가 주최한 공연</h2>
          <Link href="/create" className="rounded-full bg-black px-4 py-2 text-sm font-bold text-white transition hover:bg-[#ff5c39]">
            Create an invite
          </Link>
        </div>
        {hosted.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-dashed border-black/15 bg-white/60 p-6 text-neutral-500">
            아직 주최한 공연이 없어요.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {hosted.map((event) => (
              <li key={event.id}>
                <Link href={`/events/${event.slug}`} className="block rounded-3xl border border-black/5 bg-white p-5 shadow-sm transition hover:border-black/20">
                  <p className="font-black">{event.title}</p>
                  <p className="mt-1 text-sm text-neutral-500">
                    {dateLabel(event.startsAt)} · {event.venueName} · {event.status}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-black">구매한 티켓 · 주문</h2>
        {orders.length === 0 ? (
          <p className="mt-4 rounded-3xl border border-dashed border-black/15 bg-white/60 p-6 text-neutral-500">
            아직 주문이 없어요. 공연을 둘러보고 티켓을 구매해 보세요.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {orders.map((order) => {
              const effectiveStatus = effectiveOrderStatus(order);
              return (
                <li key={order.id} className="rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/events/${order.event.slug}`} className="font-black underline-offset-2 hover:underline">
                      {order.event.title}
                    </Link>
                    <span className="rounded-full bg-[#ffe3d9] px-3 py-1 text-xs font-bold">
                      {statusLabel[effectiveStatus] ?? effectiveStatus}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-neutral-500">
                    {order.items.map((i) => `${i.ticketType.name} ${i.quantity}장`).join(", ")}
                    {" · "}
                    {order.totalKrw.toLocaleString("ko-KR")}원
                    {" · "}
                    {dateLabel(order.event.startsAt)}
                  </p>
                  {effectiveStatus === "held" && (
                    <p className="mt-1 text-sm font-semibold text-[#ff5c39]">
                      선점 만료: {dateLabel(order.holdExpiresAt)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </main>
  );
}
