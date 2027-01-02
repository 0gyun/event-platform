import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getCurrentUserFromCookies } from "@/lib/auth";
import { config } from "@/lib/config";
import { getEventBySlug } from "@/lib/orders";

// DB-backed page: render per request (Cache Components blocking route).
export const instant = false;

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { slug } = await params;
  const query = await searchParams;
  const event = await getEventBySlug(slug);
  if (!event) notFound();
  const buyer = await getCurrentUserFromCookies();

  const initialQuantities: Record<string, number> = {};
  for (const ticket of event.ticket_types) {
    const raw = query[`t_${ticket.id}`];
    const value = Array.isArray(raw) ? raw[0] : raw;
    const quantity = value ? Number.parseInt(value, 10) : 0;
    if (Number.isInteger(quantity) && quantity > 0) {
      initialQuantities[ticket.id] = Math.min(
        quantity,
        ticket.remaining,
        config.maxQuantityPerType,
      );
    }
  }

  return (
    <main id="main" className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <Link href={`/events/${slug}`} className="text-sm font-semibold text-[var(--muted)]">
        ← 공연 페이지로
      </Link>
      <h1 className="mt-2 text-3xl font-extrabold">Checkout</h1>
      <CheckoutForm
        // Remount per checkout entry so useState(initialQuantities)
        // picks up the quantities selected on the detail page, even
        // when the router restores the previous checkout instance.
        key={`${typeof query.attempt === "string" ? query.attempt : ""}:${JSON.stringify(initialQuantities)}`}
        slug={event.slug}
        eventTitle={event.title}
        refundPolicyText={event.refund_policy_text}
        ticketTypes={event.ticket_types}
        initialQuantities={initialQuantities}
        buyer={buyer ? { name: buyer.name, phone: buyer.phone } : null}
        maxQuantityPerType={config.maxQuantityPerType}
      />
    </main>
  );
}
