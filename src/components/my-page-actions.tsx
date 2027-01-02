"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ProfileEditor({ initialName, phone }: { initialName: string; phone: string }) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data?.error?.message ?? "저장에 실패했습니다.");
        return;
      }
      setMessage("저장했어요.");
      router.refresh();
    } catch {
      setMessage("네트워크 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-end gap-3">
      <div>
        <label htmlFor="profile-name" className="text-xs font-bold text-neutral-500">이름</label>
        <input
          id="profile-name"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 block rounded-2xl border border-black/10 px-4 py-2.5 font-bold outline-none focus:border-black"
        />
      </div>
      <div>
        <span className="text-xs font-bold text-neutral-500">전화번호</span>
        <p className="mt-1 px-1 py-2.5 font-bold">{phone}</p>
      </div>
      <button
        type="button"
        disabled={busy || name.trim() === initialName || !name.trim()}
        onClick={save}
        className="rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#ff5c39] disabled:opacity-40"
      >
        저장
      </button>
      {message && <p className="w-full text-sm font-semibold text-neutral-500">{message}</p>}
    </div>
  );
}

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }
  return (
    <button
      type="button"
      disabled={busy}
      onClick={logout}
      className="rounded-full border border-black/15 bg-white px-5 py-2.5 text-sm font-bold transition hover:border-black disabled:opacity-40"
    >
      로그아웃
    </button>
  );
}
