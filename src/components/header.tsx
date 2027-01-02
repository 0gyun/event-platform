"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Me = { name: string; phone: string } | null;

export function Header() {
  const pathname = usePathname();
  const [me, setMe] = useState<Me>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/me")
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setMe(null);
          return;
        }
        const data = await res.json();
        setMe(data.user ?? null);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-black/5 bg-[#fffdf5]/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-2xl font-black tracking-tight" aria-label="오프비트 홈">
          <span aria-hidden className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5c39] text-xl text-white">≋</span>
          offbeat<span className="-ml-2 text-[#ff5c39]">.</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link href="/create" className="rounded-full bg-black px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#ff5c39] sm:px-5">
            Create an invite
          </Link>
          {me ? (
            <Link href="/me" className="flex items-center gap-2 rounded-full border border-black/15 bg-white py-1.5 pl-1.5 pr-4 text-sm font-bold transition hover:border-black" aria-label="마이페이지">
              <span aria-hidden className="flex h-7 w-7 items-center justify-center rounded-full bg-[#ffe3d9] text-sm font-black">
                {me.name.slice(0, 1)}
              </span>
              {me.name}
            </Link>
          ) : (
            <Link href="/login" className="rounded-full border border-black/15 bg-white px-4 py-2.5 text-sm font-bold transition hover:border-black sm:px-5">
              Log in
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
