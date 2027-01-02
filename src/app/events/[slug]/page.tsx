import { notFound } from "next/navigation";
import { TicketSelector } from "@/components/ticket-selector";
import { config } from "@/lib/config";
import { getEventBySlug } from "@/lib/orders";

// DB-backed page: render per request (Cache Components blocking route).
export const instant = false;

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const starts = new Date(event.starts_at);
  return (
    <main id="main" className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      {event.poster_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={event.poster_url}
          alt={`${event.title} 포스터`}
          className="aspect-[4/3] w-full rounded-3xl object-cover"
        />
      ) : null}
      <p className="mt-6 text-sm font-semibold text-[var(--accent)]">
        {event.host.name} 주최
      </p>
      <h1 className="mt-1 text-3xl font-extrabold leading-tight">{event.title}</h1>
      <dl className="mt-4 space-y-1 text-[15px]">
        <div className="flex gap-2">
          <dt aria-hidden>🗓</dt>
          <dd>
            {starts.toLocaleString("ko-KR", {
              dateStyle: "full",
              timeStyle: "short",
            })}
          </dd>
        </div>
        <div className="flex gap-2">
          <dt aria-hidden>📍</dt>
          <dd>
            {event.venue_name} · {event.venue_address}
          </dd>
        </div>
      </dl>
      <p className="mt-5 whitespace-pre-line leading-relaxed">{event.description}</p>

      <TicketSelector
        slug={event.slug}
        ticketTypes={event.ticket_types}
        maxQuantityPerType={config.maxQuantityPerType}
      />

      <section aria-label="환불 정책" className="mt-8 rounded-2xl bg-white p-4">
        <h2 className="font-bold">환불 정책</h2>
        <p className="mt-2 whitespace-pre-line text-sm text-[var(--muted)]">
          {event.refund_policy_text}
        </p>
      </section>
    </main>
  );
}
