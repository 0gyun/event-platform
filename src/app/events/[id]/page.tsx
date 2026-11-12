import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { events, getEventById, formatDate, formatPrice } from "@/data/events";
export function generateStaticParams() { return events.map(({ id }) => ({ id })); }
export async function generateMetadata({ params }: {
    params: Promise<{
        id: string;
    }>;
}) { const event = getEventById((await params).id); return { title: event?.title ?? "공연을 찾을 수 없습니다" }; }
export default async function EventDetail({ params }: {
    params: Promise<{
        id: string;
    }>;
}) {
    const event = getEventById((await params).id);
    if (!event)
        notFound();
    return <main id="main" className="container detail">
    <Link href="/#discover" className="back-link">← 공연 둘러보기</Link>
    <div className="detail-grid">
    <div>
    <Image src={event.poster} alt={`${event.title} 가상 공연 포스터`} width={600} height={420} className="detail-poster" priority/>
    <section className="detail-about">
    <p className="eyebrow">ABOUT THE LIVE</p>
    <h2>이 무대를 소개합니다</h2>
    <p>{event.blurb}</p>
    <div className="info-note">
    <strong>관람 안내</strong>
    <p>공연 시작 30분 전 입장 · 약 90분 진행 · 자유석</p>
    <p>출연진, 공연장, 일정과 관람 정보는 모두 프로토타입을 위한 가상 설정입니다.</p>
    </div>
    </section>
    </div>
    <section className="detail-summary">
    <span className="detail-category">{event.category} · {event.city}</span>
    <h1>{event.title}</h1>
    <p className="detail-artist">{event.artist}</p>
    <dl>
    <div>
    <dt>공연 일시</dt>
    <dd>{formatDate(event.startsAt)} (KST)</dd>
    </div>
    <div>
    <dt>공연 장소</dt>
    <dd>{event.city} · {event.venue}</dd>
    </div>
    <div>
    <dt>출연</dt>
    <dd>{event.artist}</dd>
    </div>
    </dl>
    <div className="ticket-price">
    <span>일반 관람권</span>
    <strong>{formatPrice(event.price)}</strong>
    </div>
    <button className="purchase-button" disabled>티켓 구매 · 준비 중</button>
    <p className="purchase-note">프론트엔드 프로토타입입니다.<br />실제 예매 및 결제는 진행되지 않습니다.</p>
    </section>
    </div>
    </main>;
}
