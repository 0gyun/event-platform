"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";
import type { ReactNode } from "react";

// 공통 layout이 유지되는 동안만 보관합니다. 새로고침 시 기본값으로 초기화됩니다.
function useDiscoveryStore() {
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [city, setCity] = useState("전체 지역");
  const [appliedCity, setAppliedCity] = useState("전체 지역");
  const [category, setCategory] = useState("전체");
  const [weekendOnly, setWeekendOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const scrollPosition = useRef(0);
  const shouldRestore = useRef(false);

  const rememberScroll = useCallback(() => {
    scrollPosition.current = window.scrollY;
  }, []);
  const requestScrollRestore = useCallback(() => {
    shouldRestore.current = true;
  }, []);
  const restoreScroll = useCallback(() => {
    if (shouldRestore.current) {
      window.scrollTo({ top: scrollPosition.current, behavior: "instant" });
      shouldRestore.current = false;
    }
  }, []);

  return {
    query, setQuery, appliedQuery, setAppliedQuery, city, setCity, appliedCity, setAppliedCity,
    category, setCategory, weekendOnly, setWeekendOnly, showAll, setShowAll,
    rememberScroll, requestScrollRestore, restoreScroll,
  };
}

const DiscoveryContext = createContext<ReturnType<typeof useDiscoveryStore> | null>(null);

export function DiscoveryProvider({ children }: { children: ReactNode }) {
  const value = useDiscoveryStore();
  return <DiscoveryContext.Provider value={value}>{children}</DiscoveryContext.Provider>;
}

export function useDiscovery() {
  const value = useContext(DiscoveryContext);
  if (!value) throw new Error("useDiscovery must be used inside DiscoveryProvider");
  return value;
}
