"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { Event } from "@/types/event";
import { formatDate, formatPrice } from "@/data/events";

type BookingStep = "select" | "review" | "complete";
const steps: { id: BookingStep; label: string }[] = [
  { id: "select", label: "티켓 선택" },
  { id: "review", label: "예매 정보 확인" },
  { id: "complete", label: "모의 예매 완료" },
];
const minQuantity = 1;
const maxQuantity = 4; // 재고와 무관한 데모용 임시 제한

export function BookingForm({ event }: { event: Event }) {
  const [quantity, setQuantity] = useState(minQuantity);
  const [step, setStep] = useState<BookingStep>("select");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const total = event.price * quantity;
  const currentStep = steps.findIndex((item) => item.id === step);

  // 초기 진입의 스크롤은 유지하고, 단계 변경 시에만 새 제목에 초점을 둡니다.
  useEffect(() => {
    if (previousStep.current !== step) {
      headingRef.current?.focus({ preventScroll: true });
      previousStep.current = step;
    }
  }, [step]);

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (step === "select") setStep("review");
    else if (step === "review") setStep("complete");
  }

  return (
    <>
      <p className="eyebrow">YOUR NEXT LIVE / DEMO BOOKING</p>
      <h1>작은 무대를 만나는 다음 단계<span className="heading-dot">.</span></h1>
      <p className="booking-intro">티켓을 선택하고 모의 예매 흐름을 경험해 보세요.</p>

      <ol className="booking-steps" aria-label="예매 진행 단계">
        {steps.map((item, index) => (
          <li key={item.id} aria-current={step === item.id ? "step" : undefined}
            className={index <= currentStep ? "is-reached" : undefined}>
            <span className="booking-step-number" aria-hidden="true">{index + 1}</span>
            <span>{item.label}</span>
          </li>
        ))}
      </ol>

      <div className="info-note booking-notice">
        <strong>실제 예매가 아닌 프론트엔드 데모입니다.</strong>
        <p>결제와 예매 저장은 진행되지 않습니다. 새로고침하거나 페이지를 벗어나면 진행 정보가 유지되지 않을 수 있습니다.</p>
      </div>

      <div className="booking-grid">
        <section className="booking-event" aria-labelledby="booking-event-title">
          <Image src={event.poster} alt={`${event.title} 가상 공연 포스터`}
            width={600} height={420} className="detail-poster" priority />
          <div className="booking-event-info">
            <span className="detail-category">{event.category} · {event.city}</span>
            <h2 id="booking-event-title">{event.title}</h2>
            <p className="detail-artist">{event.artist}</p>
            <dl>
              <div><dt>공연 일시</dt><dd>{formatDate(event.startsAt)} (KST)</dd></div>
              <div><dt>공연 장소</dt><dd>{event.city} · {event.venue}</dd></div>
              <div><dt>1매 가격</dt><dd>{formatPrice(event.price)}</dd></div>
            </dl>
          </div>
        </section>

        <section className="detail-summary booking-panel" aria-labelledby="booking-step-title">
          <p className="eyebrow">STEP 0{currentStep + 1}</p>
          <h2 id="booking-step-title" ref={headingRef} tabIndex={-1}>
            {steps[currentStep].label}
          </h2>

          {step === "complete" ? (
            <>
              <div className="booking-complete-mark" aria-hidden="true">✓</div>
              <p className="booking-complete-message">모의 예매가 완료되었어요.</p>
              <p className="booking-help">실제 티켓은 발급되지 않으며, 예매 내역도 저장되지 않습니다.</p>
              <BookingSummary quantity={quantity} price={event.price} total={total} />
              <Link href={`/events/${event.id}`} className="primary-button booking-primary">공연 상세로 돌아가기</Link>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              {step === "select" ? (
                <fieldset className="booking-quantity">
                  <legend>일반 관람권</legend>
                  <p className="booking-help" id="quantity-help">1인 1–4매 선택 가능 · 데모용 임시 제한입니다.</p>
                  <div className="booking-quantity-row">
                    <span>{formatPrice(event.price)} / 1매</span>
                    <div className="booking-quantity-controls" role="group" aria-label="티켓 수량" aria-describedby="quantity-help">
                      <button type="button" aria-label="티켓 수량 줄이기" disabled={quantity === minQuantity}
                        onClick={() => setQuantity((value) => Math.max(minQuantity, value - 1))}>−</button>
                      <output aria-live="polite" aria-label="선택한 티켓 수량">{quantity}매</output>
                      <button type="button" aria-label="티켓 수량 늘리기" disabled={quantity === maxQuantity}
                        onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))}>+</button>
                    </div>
                  </div>
                </fieldset>
              ) : (
                <p className="booking-help">선택한 공연과 수량을 확인해 주세요. 수량을 바꾸려면 이전 단계로 돌아갈 수 있습니다.</p>
              )}

              <BookingSummary quantity={quantity} price={event.price} total={total} />
              {event.price === 0 && <p className="booking-help">무료 공연입니다. 결제 없이 모의 예매를 진행합니다.</p>}
              <div className="booking-actions">
                {step === "review" && <button type="button" className="booking-secondary"
                  onClick={() => setStep("select")}>이전 단계 · 수량 수정</button>}
                <button type="submit" className="primary-button booking-primary">
                  {step === "select" ? "예매 정보 확인하기" : "모의 예매 완료하기"}
                </button>
              </div>
              <p className="purchase-note">실제 예매 및 결제는 진행되지 않습니다.</p>
            </form>
          )}
        </section>
      </div>
    </>
  );
}

function BookingSummary({ quantity, price, total }: { quantity: number; price: number; total: number }) {
  return (
    <dl className="booking-totals">
      <div><dt>선택 티켓</dt><dd>일반 관람권 {quantity}매</dd></div>
      <div><dt>1매 가격</dt><dd>{formatPrice(price)}</dd></div>
      <div className="booking-total"><dt>총 예매 금액</dt><dd><output aria-live="polite">{formatPrice(total)}</output></dd></div>
    </dl>
  );
}
