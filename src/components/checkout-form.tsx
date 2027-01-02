"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import type { TicketTypeView } from "./ticket-selector";

interface OrderResponse {
  order_id: string;
  status: string;
  total_krw: number;
  hold_expires_at: string;
}

function formatKrw(value: number) {
  return `${value.toLocaleString("ko-KR")}원`;
}

export function CheckoutForm({
  slug,
  eventTitle,
  refundPolicyText,
  ticketTypes,
  initialQuantities,
  buyer,
  maxQuantityPerType,
}: {
  slug: string;
  eventTitle: string;
  refundPolicyText: string;
  ticketTypes: TicketTypeView[];
  initialQuantities: Record<string, number>;
  buyer: { name: string; phone: string } | null;
  maxQuantityPerType: number;
}) {
  const [quantities, setQuantities] = useState(initialQuantities);
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [remainingOverrides, setRemainingOverrides] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const order = orders[orders.length - 1] ?? null;
  // One idempotency key per checkout attempt; retries reuse it.
  const idempotencyKey = useRef<string>(crypto.randomUUID());

  const selected = useMemo(
    () =>
      ticketTypes
        .map((t) => ({ ticket: t, quantity: quantities[t.id] ?? 0 }))
        .filter((s) => s.quantity > 0),
    [quantities, ticketTypes],
  );
  const total = selected.reduce(
    (sum, s) => sum + s.ticket.price_krw * s.quantity,
    0,
  );

  useEffect(() => {
    if (!order) return;
    const tick = () =>
      setSecondsLeft(
        Math.max(
          0,
          Math.floor((new Date(order.hold_expires_at).getTime() - Date.now()) / 1000),
        ),
      );
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [order]);

  async function submit() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          event_slug: slug,
          idempotency_key: idempotencyKey.current,
          items: selected.map((s) => ({
            ticket_type_id: s.ticket.id,
            quantity: s.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        const shortages = data?.error?.details?.shortages as
          | { name: string; remaining: number; requested: number }[]
          | undefined;
        if (res.status === 409 && shortages?.length) {
          setError(
            shortages
              .map((s) => `${s.name}: 잔여 ${s.remaining}장 (요청 ${s.requested}장)`)
              .join(", ") + " — 수량을 조정해 주세요.",
          );
        } else {
          setError(data?.error?.message ?? "주문 생성에 실패했습니다.");
        }
        return;
      }
      // Reflect the new hold in local remaining counts so a follow-up
      // order cannot select more than is actually left.
      setRemainingOverrides((prev) => {
        const next = { ...prev };
        for (const s of selected) {
          const current = next[s.ticket.id] ?? s.ticket.remaining;
          next[s.ticket.id] = Math.max(0, current - s.quantity);
        }
        return next;
      });
      setOrders((prev) => [...prev, data as OrderResponse]);
      setShowSuccess(true);
    } catch {
      setError("네트워크 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  function resetForNewOrder() {
    setQuantities({});
    setAgreed(false);
    setError(null);
    idempotencyKey.current = crypto.randomUUID();
    setShowSuccess(false);
  }

  if (order && showSuccess) {
    const mm = secondsLeft !== null ? String(Math.floor(secondsLeft / 60)).padStart(2, "0") : "--";
    const ss = secondsLeft !== null ? String(secondsLeft % 60).padStart(2, "0") : "--";
    return (
      <section className="mt-6 rounded-3xl bg-white p-6 text-center">
        <p className="text-4xl" aria-hidden>🎟️</p>
        <h2 className="mt-3 text-2xl font-extrabold">주문이 생성됐어요</h2>
        <p className="mt-2 text-[var(--muted)]">
          재고가 선점됐습니다. 결제 연동은 다음 단계에서 붙습니다.
        </p>
        <dl className="mx-auto mt-5 max-w-sm space-y-2 text-left">
          <div className="flex justify-between"><dt>주문 번호</dt><dd className="font-mono text-sm">{order.order_id}</dd></div>
          <div className="flex justify-between"><dt>상태</dt><dd className="font-semibold">{order.status}</dd></div>
          <div className="flex justify-between"><dt>총액</dt><dd className="font-semibold">{formatKrw(order.total_krw)}</dd></div>
          <div className="flex justify-between">
            <dt>선점 만료까지</dt>
            <dd className="font-mono font-bold text-[var(--accent)]">{mm}:{ss}</dd>
          </div>
        </dl>
        {secondsLeft === 0 ? (
          <p className="mt-4 text-sm text-[var(--muted)]">선점이 만료됐어요.</p>
        ) : null}
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={resetForNewOrder}
            className="w-full rounded-full bg-[var(--accent)] py-3 font-extrabold text-white"
          >
            새로 주문하기
          </button>
          <Link
            href={`/events/${slug}`}
            className="w-full rounded-full border border-[var(--line)] py-3 font-bold"
          >
            공연 페이지로
          </Link>
        </div>
      </section>
    );
  }

  const selectable = ticketTypes.filter((t) => t.on_sale || (quantities[t.id] ?? 0) > 0);

  return (
    <div className="mt-6 space-y-4">
      {orders.length > 0 ? (
        <section aria-label="선점 중인 주문" className="rounded-3xl bg-white p-5">
          <h2 className="font-bold">선점 중인 주문</h2>
          <ul className="mt-2 space-y-1 text-sm text-[var(--muted)]">
            {orders.map((o) => (
              <li key={o.order_id} className="flex justify-between gap-3">
                <span className="font-mono">{o.order_id.slice(0, 8)}…</span>
                <span>
                  {formatKrw(o.total_krw)} · {o.status} · 만료{" "}
                  {new Date(o.hold_expires_at).toLocaleTimeString("ko-KR")}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section aria-label="주문 요약" className="rounded-3xl bg-white p-5">
        <h2 className="font-bold">{eventTitle}</h2>
        {selectable.length === 0 ? (
          <p className="mt-3 text-[var(--muted)]">구매 가능한 티켓이 없어요.</p>
        ) : (
          <ul className="mt-3 space-y-3">
            {selectable.map((ticket) => {
              const quantity = quantities[ticket.id] ?? 0;
              const remaining = remainingOverrides[ticket.id] ?? ticket.remaining;
              return (
              <li key={ticket.id} className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{ticket.name}</p>
                  <p className="text-sm text-[var(--muted)]">{formatKrw(ticket.price_krw)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label={`${ticket.name} 수량 줄이기`}
                    className="h-8 w-8 rounded-full border border-[var(--line)]"
                    onClick={() =>
                      setQuantities((p) => ({ ...p, [ticket.id]: Math.max(0, quantity - 1) }))
                    }
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-semibold">{quantity}</span>
                  <button
                    type="button"
                    aria-label={`${ticket.name} 수량 늘리기`}
                    disabled={quantity >= Math.min(remaining, maxQuantityPerType)}
                    className="h-8 w-8 rounded-full border border-[var(--line)] disabled:opacity-40"
                    onClick={() =>
                      setQuantities((p) => ({ ...p, [ticket.id]: quantity + 1 }))
                    }
                  >
                    +
                  </button>
                </div>
                <p className="w-24 text-right font-semibold">
                  {formatKrw(ticket.price_krw * quantity)}
                </p>
              </li>
              );
            })}
          </ul>
        )}
        <div className="mt-4 flex justify-between border-t border-[var(--line)] pt-4 text-lg font-extrabold">
          <span>총액</span>
          <span>{formatKrw(total)}</span>
        </div>
      </section>

      <section aria-label="구매자 정보" className="rounded-3xl bg-white p-5">
        <h2 className="font-bold">구매자 정보</h2>
        {buyer ? (
          <p className="mt-2 text-[var(--muted)]">
            {buyer.name} · {buyer.phone}
          </p>
        ) : (
          <p className="mt-2 text-[var(--muted)]">
            로그인이 필요합니다. (전화번호 OTP 로그인은 다음 단계)
          </p>
        )}
      </section>

      <section className="rounded-3xl bg-white p-5">
        <h2 className="font-bold">환불 정책</h2>
        <p className="mt-2 whitespace-pre-line text-sm text-[var(--muted)]">
          {refundPolicyText}
        </p>
        <label className="mt-4 flex items-start gap-2">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 h-4 w-4"
          />
          <span>환불 정책과 이용약관에 동의합니다.</span>
        </label>
      </section>

      {error ? (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 font-semibold text-red-700">
          {error}{" "}
          <Link href={`/events/${slug}`} className="underline">
            공연 페이지로 돌아가기
          </Link>
        </p>
      ) : null}

      <button
        type="button"
        disabled={!agreed || submitting || selected.length === 0 || !buyer}
        onClick={submit}
        className="w-full rounded-full bg-[var(--accent)] py-4 text-lg font-extrabold text-white disabled:opacity-40"
      >
        {submitting ? "주문 생성 중…" : `${formatKrw(total)} 결제하기`}
      </button>
    </div>
  );
}
