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
  const [open, setOpen] = useState(false);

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
  const onSaleTickets = ticketTypes.filter((t) => t.on_sale);
  const lowestPrice = onSaleTickets.length
    ? Math.min(...onSaleTickets.map((t) => t.price_krw))
    : null;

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
    <>
      {/* Sticky bottom RSVP / purchase bar (Partiful style) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-black/5 bg-white/95 backdrop-blur">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <p className="leading-tight">
            <span className="block text-sm text-neutral-500">
              {lowestPrice === null ? "판매 중인 티켓 없음" : "티켓"}
            </span>
            <strong className="text-lg">
              {lowestPrice === null
                ? "—"
                : lowestPrice === 0
                  ? "무료"
                  : `${formatKrw(lowestPrice)}부터`}
            </strong>
          </p>
          <button
            type="button"
            disabled={lowestPrice === null}
            onClick={() => setOpen(true)}
            className="rounded-full bg-[#ff5c39] px-8 py-3.5 text-base font-bold text-white transition hover:bg-black disabled:opacity-40"
          >
            티켓 구매
          </button>
        </div>
      </div>

      {open ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-label="티켓 선택"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-[#fffdf5] p-6 shadow-2xl sm:rounded-[2rem]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-black tracking-tight">티켓 선택</h2>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-black/5 text-lg"
              >
                ✕
              </button>
            </div>
            <ul className="mt-5 space-y-3">
              {ticketTypes.map((ticket) => {
                const quantity = quantities[ticket.id] ?? 0;
                const selectable = ticket.on_sale;
                return (
                  <li
                    key={ticket.id}
                    className="flex items-center justify-between gap-4 rounded-3xl border border-black/5 bg-white p-4 shadow-sm"
                  >
                    <div>
                      <p className="font-bold">{ticket.name}</p>
                      <p className="text-sm text-neutral-500">
                        {formatKrw(ticket.price_krw)} · {stateLabel(ticket)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`${ticket.name} 수량 줄이기`}
                        disabled={!selectable || quantity === 0}
                        onClick={() => setQuantity(ticket, quantity - 1)}
                        className="h-9 w-9 rounded-full border border-black/10 bg-white text-lg disabled:opacity-40"
                      >
                        −
                      </button>
                      <span className="w-6 text-center font-bold" aria-live="polite">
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
                        className="h-9 w-9 rounded-full border border-black/10 bg-white text-lg disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="mt-6 flex items-center justify-between rounded-3xl bg-black p-4 text-white">
              <span>
                총 {totalCount}장 · <strong>{formatKrw(total)}</strong>
              </span>
              <button
                type="button"
                disabled={totalCount === 0}
                onClick={goCheckout}
                className="rounded-full bg-[#ff5c39] px-6 py-3 font-bold text-white disabled:opacity-40"
              >
                checkout으로
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
