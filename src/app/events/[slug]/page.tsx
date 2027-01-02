import { notFound } from "next/navigation";
import { TicketSelector } from "@/components/ticket-selector";
import { config } from "@/lib/config";
import { getEventBySlug } from "@/lib/orders";

// DB-backed page: render per request (Cache Components blocking route).
export const instant = false;

// Guest list is a mock until RSVP/attendee data exists. Deterministic
// per slug so the numbers don't jump between renders.
function mockGuestCounts(slug: string) {
  let hash = 0;
  for (const ch of slug) hash = (hash * 31 + ch.charCodeAt(0)) % 997;
  return { going: 12 + (hash % 60), interested: 5 + (hash % 35) };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const starts = new Date(event.starts_at);
  const ends = new Date(event.ends_at);
  const totalCapacity = event.ticket_types.reduce((s, t) => s + t.capacity, 0);
  const totalRemaining = event.ticket_types
    .filter((t) => t.on_sale)
    .reduce((s, t) => s + t.remaining, 0);
  const guests = mockGuestCounts(event.slug);
  const dateLabel = starts.toLocaleString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
  const endLabel = ends.toLocaleString("ko-KR", { hour: "numeric", minute: "2-digit" });

  return (
    <main id="main" className="bg-[#fffdf5] pb-32">
      <div className="mx-auto w-full max-w-3xl px-4 pt-6 sm:px-6">
        {event.poster_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.poster_url}
            alt={`${event.title} 포스터`}
            className="aspect-[4/3] w-full rounded-[2rem] object-cover shadow-sm sm:aspect-[16/10]"
          />
        ) : null}

        <p className="mt-7 inline-block rounded-full bg-[#ffe3d9] px-3 py-1 text-xs font-bold text-[#c2410c]">
          {event.visibility === "public" ? "Public Event" : "Private Event"}
        </p>
        <h1 className="mt-3 text-4xl font-black leading-tight tracking-tight sm:text-5xl">
          {event.title}
        </h1>
        <p className="mt-3 text-lg font-medium text-neutral-600">
          {dateLabel} – {endLabel}
        </p>

        <div className="mt-5 flex items-center gap-3">
          <span aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-black text-base font-black text-white">
            {event.host.name.slice(0, 1)}
          </span>
          <p className="leading-tight">
            <span className="block text-sm text-neutral-500">Hosted by</span>
            <strong>{event.host.name}</strong>
          </p>
          {totalCapacity > 0 ? (
            <span className="ml-auto rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-sm">
              {totalRemaining}/{totalCapacity} spots left
            </span>
          ) : null}
        </div>

        <dl className="mt-7 space-y-3 rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
          <div className="flex gap-3">
            <dt aria-hidden>🗓️</dt>
            <dd>
              {starts.toLocaleString("ko-KR", { dateStyle: "full", timeStyle: "short" })}
              {" – "}
              {endLabel}
            </dd>
          </div>
          <div className="flex gap-3">
            <dt aria-hidden>📍</dt>
            <dd>
              <strong>{event.venue_name}</strong>
              <span className="block text-neutral-500">{event.venue_address}</span>
            </dd>
          </div>
        </dl>

        <p className="mt-7 whitespace-pre-line text-[17px] leading-relaxed">{event.description}</p>

        <section aria-label="Guest List" className="mt-10">
          <h2 className="text-2xl font-black tracking-tight">Guest List</h2>
          <p className="mt-2 font-medium text-neutral-600">
            {guests.going} Going · {guests.interested} Interested
          </p>
          <div className="mt-3 flex -space-x-2" aria-hidden>
            {["#ff5c39", "#ffb03a", "#4f9cf9", "#7bc47f", "#b388ff"].map((color) => (
              <span
                key={color}
                className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-[#fffdf5] text-sm"
                style={{ background: color }}
              >
                ☺
              </span>
            ))}
          </div>
          <p className="mt-3 text-sm text-neutral-400">게스트 목록은 준비 중이에요. 수치는 예시입니다.</p>
        </section>

        <section aria-label="환불 정책" className="mt-10 rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="font-bold">환불 정책</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-neutral-500">
            {event.refund_policy_text}
          </p>
        </section>
      </div>

      <TicketSelector
        slug={event.slug}
        ticketTypes={event.ticket_types}
        maxQuantityPerType={config.maxQuantityPerType}
      />
    </main>
  );
}
