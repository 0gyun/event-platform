"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

export interface TicketTypeView {
  id: string;
  name: string;
  price_krw: number;
  remaining: number;
  sales_start_at: string;
  sales_state: string;
  on_sale: boolean;
}

function formatKrw(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

function stateLabel(ticket: TicketTypeView) {
  switch (ticket.sales_state) {
    case "sold_out":
      return "매진";
    case "upcoming":
      return `판매 예정 · ${new Date(ticket.sales_start_at).toLocaleString("ko-KR")} 오픈`;
    case "ended":
      return "판매 종료";
    case "not_published":
      return "판매 전";
    default:
      return `잔여 ${ticket.remaining}장`;
  }
}

export function TicketSelector({
  slug,
  ticketTypes,
  maxQuantityPerType,
}: {
  slug: string;
  ticketTypes: TicketTypeView[];
  maxQuantityPerType: number;
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  // Returning via browser back / router cache must not resurrect the
  // previous selection.
  useEffect(() => {
    const reset = () => setQuantities({});
    window.addEventListener("pageshow", reset);
    window.addEventListener("popstate", reset);
    return () => {
      window.removeEventListener("pageshow", reset);
      window.removeEventListener("popstate", reset);
    };
  }, []);

  const total = useMemo(
    () =>
      ticketTypes.reduce(
        (sum, t) => sum + t.price_krw * (quantities[t.id] ?? 0),
        0,
      ),
    [quantities, ticketTypes],
  );
  const totalCount = Object.values(quantities).reduce((a, b) => a + b, 0);

  function setQuantity(ticket: TicketTypeView, next: number) {
    const cap = Math.min(ticket.remaining, maxQuantityPerType);
    setQuantities((prev) => ({
      ...prev,
      [ticket.id]: Math.max(0, Math.min(cap, next)),
    }));
  }

  function goCheckout() {
    const params = new URLSearchParams();
    for (const t of ticketTypes) {
      const q = quantities[t.id] ?? 0;
      if (q > 0) params.set(`t_${t.id}`, String(q));
    }
    // A fresh attempt id per entry forces the checkout form to remount
    // with these quantities instead of restoring its previous (reset)
    // state from the router cache.
    params.set("attempt", crypto.randomUUID());
    router.push(`/events/${slug}/checkout?${params.toString()}`);
    // Clear before the cached detail page can be restored with the
    // old selection still in place.
    setQuantities({});
  }

  return (
    <section aria-label="티켓 선택" className="mt-8">
      <h2 className="text-xl font-bold">티켓</h2>
      <ul className="mt-4 space-y-3">
        {ticketTypes.map((ticket) => {
          const quantity = quantities[ticket.id] ?? 0;
          const selectable = ticket.on_sale;
          return (
            <li
              key={ticket.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--line)] bg-white p-4"
            >
              <div>
                <p className="font-semibold">{ticket.name}</p>
                <p className="text-sm text-[var(--muted)]">
                  {formatKrw(ticket.price_krw)} · {stateLabel(ticket)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`${ticket.name} 수량 줄이기`}
                  disabled={!selectable || quantity === 0}
                  onClick={() => setQuantity(ticket, quantity - 1)}
                  className="h-9 w-9 rounded-full border border-[var(--line)] bg-white text-lg disabled:opacity-40"
                >
                  −
                </button>
                <span className="w-6 text-center font-semibold" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label={`${ticket.name} 수량 늘리기`}
                  disabled={
                    !selectable ||
                    quantity >= Math.min(ticket.remaining, maxQuantityPerType)
                  }
                  onClick={() => setQuantity(ticket, quantity + 1)}
                  className="h-9 w-9 rounded-full border border-[var(--line)] bg-white text-lg disabled:opacity-40"
                >
                  +
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="sticky bottom-4 mt-6 rounded-2xl bg-[var(--foreground)] p-4 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <span>
            총 {totalCount}장 · <strong>{formatKrw(total)}</strong>
          </span>
          <button
            type="button"
            disabled={totalCount === 0}
            onClick={goCheckout}
            className="rounded-full bg-[var(--accent)] px-6 py-3 font-bold text-white disabled:opacity-40"
          >
            티켓 구매
          </button>
        </div>
      </div>
    </section>
  );
}
