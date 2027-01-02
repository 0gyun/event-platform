import Image from "next/image";
import Link from "next/link";
import { EventBrowser } from "@/components/event-browser";
import { events } from "@/data/events";

const features = [
  { emoji: "🔗", title: "링크 하나로 초대", body: "공연 페이지를 만들면 공유 링크가 생겨요. 관객은 앱 설치 없이 링크에서 바로 티켓을 삽니다." },
  { emoji: "🎟️", title: "유료 티켓 판매", body: "티켓 종류, 가격, 정원을 호스트가 정하고 재고는 선점 방식으로 안전하게 관리돼요." },
  { emoji: "📱", title: "QR로 입장", body: "구매한 티켓은 QR로 발급되고, 공연 당일 스캔 한 번으로 체크인합니다." },
  { emoji: "🧑‍🤝‍🧑", title: "게스트 리스트", body: "누가 오는지 한눈에. 호스트는 참석자 명단과 판매 현황을 바로 확인할 수 있어요." },
];

export default function Home() {
  const featured = events.filter((e) => e.popular);
  return (
    <main id="main" className="bg-[#fffdf5]">
      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-16 text-center sm:px-6 sm:pt-24">
        <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#ff5c39]">offbeat</p>
        <h1 className="mt-4 text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
          공연은
          <br />
          링크 하나로<span className="text-[#ff5c39]">.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-neutral-500">
          초대장을 만들고, 티켓을 팔고, 관객을 맞이하세요.
          <br />
          작은 무대를 위한 가장 쉬운 hosting.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href="/create" className="rounded-full bg-black px-7 py-3.5 text-base font-bold text-white transition hover:bg-[#ff5c39]">
            Create an invite
          </Link>
          <a href="#discover" className="rounded-full border border-black/15 bg-white px-7 py-3.5 text-base font-bold transition hover:border-black">
            공연 둘러보기
          </a>
        </div>

        {/* Poster collage */}
        <div className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4" aria-label="추천 공연">
          {featured.map((event, i) => (
            <Link
              key={event.id}
              href={`/events/${event.id}`}
              className={`group overflow-hidden rounded-3xl shadow-sm transition hover:-translate-y-1 hover:shadow-xl ${i % 2 === 1 ? "sm:translate-y-6" : ""}`}
            >
              <Image src={event.poster} alt={`${event.title} 포스터`} width={600} height={760} className="aspect-[3/4] w-full object-cover" />
              <span className="block bg-white px-4 py-3 text-left">
                <span className="block truncate font-bold">{event.title}</span>
                <span className="block truncate text-sm text-neutral-500">{event.city} · {event.venue}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6" aria-label="기능 소개">
        <h2 className="text-center text-3xl font-black tracking-tight sm:text-4xl">호스트에게 필요한 모든 것</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => (
            <article key={f.title} className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
              <span aria-hidden className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#ffe3d9] text-2xl">{f.emoji}</span>
              <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
              <p className="mt-2 leading-relaxed text-neutral-500">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Discover (existing search/filter) */}
      <section aria-label="공연 둘러보기" className="border-t border-black/5 bg-white/60 py-4">
        <EventBrowser />
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto w-full max-w-6xl px-4 py-20 text-center sm:px-6">
        <h2 className="text-4xl font-black tracking-tight sm:text-5xl">다음 무대, 당신이 열 차례예요</h2>
        <p className="mt-4 text-lg text-neutral-500">몇 분이면 초대장이 완성됩니다.</p>
        <Link href="/create" className="mt-8 inline-block rounded-full bg-[#ff5c39] px-8 py-4 text-base font-bold text-white transition hover:bg-black">
          Create an invite
        </Link>
      </section>
    </main>
  );
}
