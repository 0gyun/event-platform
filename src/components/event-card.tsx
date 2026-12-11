"use client";

import Image from "next/image";
import Link from "next/link";
import type { Event } from "@/types/event";
import { formatDate, formatPrice } from "@/data/events";
import { useDiscovery } from "./discovery-state";
export function EventCard({ event }: {
    event: Event;
}) {
    const { rememberScroll } = useDiscovery();
    return <article className="event-card">
    <Link href={`/events/${event.id}`} className="card-link" onNavigate={rememberScroll}>
    <div className="poster-wrap">
    <Image src={event.poster} alt={`${event.title} 가상 공연 포스터`} width={600} height={420} className="poster"/>
    <span className="poster-tag">{event.category}</span>
    <span className="poster-arrow" aria-hidden="true">↗</span>
    </div>
    <div className="card-body">
    <p className="event-date">{formatDate(event.startsAt)}</p>
    <h3>{event.title}</h3>
    <p className="artist">{event.artist}</p>
    <p className="venue">{event.city} · {event.venue}</p>
    <p className="price">{formatPrice(event.price)}<span>상세 보기 ↗</span>
    </p>
    </div>
    </Link>
    </article>;
}
