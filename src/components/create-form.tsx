"use client";

import { useMemo, useState } from "react";

const posters = [
  "/posters/wave.svg",
  "/posters/blue.svg",
  "/posters/season.svg",
  "/posters/curtain.svg",
  "/posters/strings.svg",
  "/posters/laugh.svg",
];

const inputClass =
  "w-full rounded-2xl border border-black/10 bg-white px-4 py-3 outline-none transition focus:border-[#ff5c39]";
const labelClass = "mb-1.5 block text-sm font-bold";

export function CreateForm() {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [coHost, setCoHost] = useState("");
  const [venue, setVenue] = useState("");
  const [address, setAddress] = useState("");
  const [description, setDescription] = useState("");
  const [poster, setPoster] = useState(posters[0]);
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [ticketName, setTicketName] = useState("일반석");
  const [price, setPrice] = useState(30000);
  const [capacity, setCapacity] = useState(50);
  const [salesStart, setSalesStart] = useState("");
  const [salesEnd, setSalesEnd] = useState("");

  const dateLabel = useMemo(() => {
    if (!date) return "날짜 미정";
    const d = new Date(`${date}T${time || "19:00"}`);
    return d.toLocaleString("ko-KR", {
      month: "long",
      day: "numeric",
      weekday: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  }, [date, time]);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
      {/* Form */}
      <form className="space-y-8" onSubmit={(e) => e.preventDefault()}>
        <section>
          <label className={labelClass} htmlFor="create-title">공연 제목</label>
          <input
            id="create-title"
            className={`${inputClass} text-xl font-bold`}
            placeholder="Untitled Event"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="create-date">날짜</label>
            <input id="create-date" type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="create-time">시작 시간</label>
            <input id="create-time" type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
        </section>

        <section>
          <label className={labelClass} htmlFor="create-cohost">공동 host</label>
          <input
            id="create-cohost"
            className={inputClass}
            placeholder="함께 주최하는 사람의 이름 또는 전화번호"
            value={coHost}
            onChange={(e) => setCoHost(e.target.value)}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="create-venue">장소 이름</label>
            <input id="create-venue" className={inputClass} placeholder="예: 오프비트 홀" value={venue} onChange={(e) => setVenue(e.target.value)} />
          </div>
          <div>
            <label className={labelClass} htmlFor="create-address">주소</label>
            <input id="create-address" className={inputClass} placeholder="예: 서울특별시 마포구 …" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </section>

        <section>
          <label className={labelClass} htmlFor="create-description">공연 설명</label>
          <textarea
            id="create-description"
            className={`${inputClass} min-h-32 resize-y`}
            placeholder="어떤 공연인지, 관객이 알아야 할 것을 적어주세요."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </section>

        <section>
          <span className={labelClass}>커버 이미지</span>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
            {posters.map((p) => (
              <button
                key={p}
                type="button"
                aria-label={`포스터 ${p} 선택`}
                aria-pressed={poster === p}
                onClick={() => setPoster(p)}
                className={`overflow-hidden rounded-2xl ring-offset-2 transition ${poster === p ? "ring-4 ring-[#ff5c39]" : "hover:opacity-80"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p} alt="" className="aspect-[3/4] w-full object-cover" />
              </button>
            ))}
          </div>
          <p className="mt-2 text-sm text-neutral-400">이미지 업로드는 준비 중이에요. 지금은 기본 포스터 중 골라주세요.</p>
        </section>

        <section className="rounded-3xl border border-black/5 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-black">티켓</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="ticket-name">티켓 이름</label>
              <input id="ticket-name" className={inputClass} value={ticketName} onChange={(e) => setTicketName(e.target.value)} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ticket-price">가격 (원)</label>
              <input id="ticket-price" type="number" min={0} step={1000} className={inputClass} value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ticket-capacity">정원 (Max Capacity)</label>
              <input id="ticket-capacity" type="number" min={0} className={inputClass} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="sales-start">판매 시작</label>
              <input id="sales-start" type="date" className={inputClass} value={salesStart} onChange={(e) => setSalesStart(e.target.value)} />
            </div>
            <div>
              <label className={labelClass} htmlFor="sales-end">판매 종료</label>
              <input id="sales-end" type="date" className={inputClass} value={salesEnd} onChange={(e) => setSalesEnd(e.target.value)} />
            </div>
          </div>
        </section>

        <section>
          <span className={labelClass}>공개 범위</span>
          <div className="flex gap-2" role="radiogroup" aria-label="공개 범위">
            {(
              [
                ["public", "🌐 공개 (검색·탐색에 노출)"],
                ["private", "🔒 링크 전용"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={visibility === value}
                onClick={() => setVisibility(value)}
                className={`rounded-full px-4 py-2.5 text-sm font-bold transition ${visibility === value ? "bg-black text-white" : "border border-black/15 bg-white"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled
            title="DB 저장 연결은 다음 단계에서 합니다"
            className="rounded-full bg-[#ff5c39] px-8 py-3.5 font-bold text-white opacity-50"
          >
            초대장 만들기 (준비 중)
          </button>
          <p className="text-sm text-neutral-400">지금은 미리보기까지만 동작해요. 저장은 다음 단계에서 연결합니다.</p>
        </div>
      </form>

      {/* Live preview */}
      <aside aria-label="미리보기" className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-3 text-sm font-bold uppercase tracking-widest text-neutral-400">Preview</p>
        <div className="overflow-hidden rounded-[2rem] border border-black/5 bg-white shadow-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={poster} alt="선택한 포스터 미리보기" className="aspect-[4/3] w-full object-cover" />
          <div className="p-5">
            <p className="inline-block rounded-full bg-[#ffe3d9] px-2.5 py-0.5 text-xs font-bold text-[#c2410c]">
              {visibility === "public" ? "Public Event" : "Private Event"}
            </p>
            <h2 className="mt-2 text-2xl font-black leading-tight tracking-tight">
              {title || "Untitled Event"}
            </h2>
            <p className="mt-1.5 font-medium text-neutral-600">{dateLabel}</p>
            <p className="mt-1 text-sm text-neutral-500">
              Hosted by 나{coHost ? ` · ${coHost}` : ""}
            </p>
            <p className="mt-2 text-sm text-neutral-500">
              📍 {venue || "장소 미정"}
              {address ? ` · ${address}` : ""}
            </p>
            {description ? (
              <p className="mt-3 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-neutral-600">{description}</p>
            ) : null}
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#fffdf5] px-4 py-3">
              <span className="text-sm font-bold">
                {ticketName || "티켓"} · {capacity} spots
              </span>
              <strong>{price === 0 ? "무료" : `${price.toLocaleString("ko-KR")}원`}</strong>
            </div>
            <button type="button" disabled className="mt-4 w-full rounded-full bg-[#ff5c39] py-3 font-bold text-white opacity-70">
              티켓 구매
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
