export const categories = ["밴드", "인디", "재즈", "클래식", "연극", "코미디"] as const;
export type EventCategory = (typeof categories)[number];
export type Event = {
    id: string;
    title: string;
    artist: string;
    category: EventCategory;
    city: string;
    venue: string;
    startsAt: string;
    price: number;
    blurb: string;
    poster: string;
    popular: boolean;
};
