import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking-form";
import { getEventById } from "@/data/events";

type BookingPageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: BookingPageProps) {
  const event = getEventById((await params).id);
  return { title: event ? `${event.title} · 모의 예매` : "공연을 찾을 수 없습니다" };
}

export default function BookingPage({ params }: BookingPageProps) {
  return (
    <main id="main" className="container detail booking-page">
      <Suspense fallback={<BookingSkeleton />}>
        <BookingContent params={params} />
      </Suspense>
    </main>
  );
}

async function BookingContent({ params }: BookingPageProps) {
  const event = getEventById((await params).id);
  if (!event) notFound();

  return (
    <>
      <Link href={`/events/${event.id}`} className="back-link">← 공연 상세로</Link>
      <BookingForm key={event.id} event={event} />
    </>
  );
}

function BookingSkeleton() {
  return (
    <div role="status" aria-label="예매 정보를 불러오는 중">
      <span className="sr-only">예매 정보를 불러오는 중입니다.</span>
      <div className="space-y-6 motion-safe:animate-pulse" aria-hidden="true">
        <div className="h-6 w-40 rounded bg-stone-200" />
        <div className="h-16 rounded bg-stone-100" />
        <div className="detail-grid">
          <div className="aspect-[10/7] rounded-lg bg-stone-200" />
          <div className="h-72 rounded-lg bg-stone-100" />
        </div>
      </div>
    </div>
  );
}
