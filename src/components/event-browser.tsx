"use client";
import { useLayoutEffect } from "react";
import type { FormEvent } from "react";
import { categories } from "@/types/event";
import { cities, events, isWeekend } from "@/data/events";
import { EventCard } from "./event-card";
import { useDiscovery } from "./discovery-state";
const symbols = ["✳", "♫", "✦", "◉", "♬", "◐", "☺"];
export function EventBrowser() {
    const { query, setQuery, appliedQuery, setAppliedQuery, city, setCity, appliedCity, setAppliedCity,
        category, setCategory, weekendOnly, setWeekendOnly, showAll, setShowAll,
        restoreScroll } = useDiscovery();
    useLayoutEffect(() => { restoreScroll(); }, [restoreScroll]);
    const reset = () => { setQuery(""); setAppliedQuery(""); setCity("전체 지역"); setAppliedCity("전체 지역"); setCategory("전체"); setWeekendOnly(false); setShowAll(false); };
    function applySearch(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setAppliedQuery(query);
        setAppliedCity(city);
        document.getElementById("results")?.scrollIntoView({
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
        });
    }
    const normalized = appliedQuery.trim().toLocaleLowerCase("ko-KR");
    const filtered = events.filter((event) => (appliedCity === "전체 지역" || event.city === appliedCity) &&
        (category === "전체" || event.category === category) &&
        (!weekendOnly || isWeekend(event)) &&
        `${event.title} ${event.artist} ${event.city} ${event.venue} ${event.category}`.toLocaleLowerCase("ko-KR").includes(normalized));
    const active = showAll || !!normalized || appliedCity !== "전체 지역" || category !== "전체" || weekendOnly;
    const popular = active ? filtered : filtered.filter((event) => event.popular);
    const weekend = filtered.filter(isWeekend);
    return <>
    <section className="hero">
    <div className="container hero-inner">
      <div className="hero-copy">
    <p className="eyebrow">
    <span /> LIVE CLOSE. FEEL MORE.</p>
    <h1>나의 취향이<br />무대가 되는 순간<span>.</span>
    </h1>
    <p className="hero-description">익숙한 동네에서 만나는 뜻밖의 라이브.<br />오늘, 마음에 남을 작은 공연을 발견하세요.</p>
    <a href="#discover" className="hero-link">나만의 공연 찾기 <span>↗</span>
    </a>
    </div>
      <div className="hero-art" aria-hidden="true">
    <div className="orbit orbit-one"/>
    <div className="orbit orbit-two"/>
    <div className="art-caption">GOOD MUSIC<br />GREAT MOMENTS</div>
    <div className="art-star">✳</div>
    <div className="ticket">
    <span>OFFBEAT LIVE SESSION</span>
    <strong>작은 무대,<br />가장 가까운 감동.</strong>
    <div className="ticket-bottom">YOUR NEXT FAVORITE NIGHT <span>↗</span>
    </div>
    </div>
    <span className="art-number">VOL. 011 / NOVEMBER 2026</span>
    </div>
    </div>
    </section>
    <div className="container discovery" id="discover">
      <form className="search-panel" onSubmit={applySearch} aria-label="공연 검색">
    <div className="search-field">
    <span aria-hidden="true">⌕</span>
    <label className="sr-only" htmlFor="event-search">공연명, 아티스트, 공연장 검색</label>
    <input id="event-search" type="search" placeholder="어떤 공연을 찾고 있나요?" value={query} onChange={(e) => setQuery(e.target.value)}/>
    </div>
    <div className="city-field">
    <span aria-hidden="true">◎</span>
    <label className="sr-only" htmlFor="city">지역 선택</label>
    <select id="city" value={city} onChange={(e) => setCity(e.target.value)}>{["전체 지역", ...cities].map((item) => <option key={item}>{item}</option>)}</select>
    </div>
    <button className="search-button" type="submit">공연 찾기 <span aria-hidden="true">↗</span>
    </button>
    </form>
    {/* <p className="mt-3 text-xs text-[var(--muted)]" role="status">
      적용 검색어: {appliedQuery || "전체"} · 적용 지역: {appliedCity}
      {(query !== appliedQuery || city !== appliedCity) && " · 검색 조건이 변경되었습니다. 공연 찾기를 눌러 적용하세요."}
    </p> */}
      <div className="categories" aria-label="공연 카테고리">{["전체", ...categories].map((item, index) => <button key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={category === item ? "category selected" : "category"}>
        <span aria-hidden="true">{symbols[index]}</span>{item}</button>)}</div>
      <section className="event-section" id="results">
    <div className="section-heading">
    <div>
    <p className="eyebrow">FIND YOUR NEXT LIVE</p>
    <h2>{active ? "취향에 맞는 공연" : "지금 눈여겨볼 공연"}<span className="heading-dot">.</span>
    </h2>
    <p>{active ? `${filtered.length}개의 공연을 찾았어요.` : "가까이에서 만날수록 더 특별한, 이번 달의 작은 무대."}</p>
    </div>
    <div className="result-controls">
    {!active && <button className="reset" onClick={() => setShowAll(true)}>전체 공연 보기 ↗</button>}
    <label className="weekend-toggle">
    <input type="checkbox" checked={weekendOnly} onChange={(e) => setWeekendOnly(e.target.checked)}/>이번 주말만</label>{active && <button className="reset" onClick={reset}>필터 초기화 ↺</button>}</div>
    </div>
    <p className="sr-only" role="status">검색 결과 {filtered.length}개</p>
        {popular.length ? <div className="event-grid">{popular.map((event) => <EventCard key={event.id} event={event}/>)}</div> : <div className="empty">
        <span aria-hidden="true">⌕</span>
        <h3>아직 딱 맞는 공연이 없어요</h3>
        <p>다른 검색어나 지역, 카테고리로 새로운 무대를 찾아보세요.</p>
        <button className="primary-button" onClick={reset}>모든 공연 다시 보기</button>
        </div>}
      </section>
      {!active && <section className="event-section weekend-section">
        <div className="section-heading">
        <div>
        <p className="eyebrow">MAKE IT A LIVE WEEKEND</p>
        <h2>이번 주말, 무대 앞에서<span className="heading-dot">.</span>
        </h2>
        <p>11월 14일–15일 · 평범한 주말에 조금 다른 리듬을 더해보세요.</p>
        </div>
        <span className="section-count">{weekend.length}개의 공연 ↗</span>
        </div>
        <div className="event-grid">{weekend.map((event) => <EventCard key={event.id} event={event}/>)}</div>
        </section>}
      <aside className="discovery-note">
    <span aria-hidden="true">✳</span>
    <div>
    <h2>큰 공연장 밖에도, 좋은 음악은 흐르니까.</h2>
    <p>동네의 작은 무대와 새로운 아티스트를 발견하는 곳, 오프비트.</p>
    </div>
    <span className="note-label">SMALL STAGE. BIG FEELING.</span>
    </aside>
    <p className="demo-note">탐색 데모 기준일: 2026.11.12 · 실제 판매 중인 공연이 아닙니다.</p>
    </div>
  </>;
}
