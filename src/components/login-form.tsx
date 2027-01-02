"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Step = "phone" | "code";

export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendLeft, setResendLeft] = useState(0);

  useEffect(() => {
    if (resendLeft <= 0) return;
    const t = setInterval(() => setResendLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [resendLeft]);

  async function requestCode() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "인증번호 요청에 실패했습니다.");
        const retry = data?.error?.details?.retry_after_seconds;
        if (typeof retry === "number") setResendLeft(retry);
        return;
      }
      // dev_code is only present outside production (server-enforced).
      setDevCode(typeof data.dev_code === "string" ? data.dev_code : null);
      setResendLeft(data.resend_after_seconds ?? 60);
      setStep("code");
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error?.message ?? "인증에 실패했습니다.");
        return;
      }
      router.push("/me");
      router.refresh();
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-sm rounded-3xl border border-black/5 bg-white p-6 text-left shadow-sm">
      {step === "phone" ? (
        <>
          <label htmlFor="phone" className="text-sm font-bold">전화번호</label>
          <input
            id="phone"
            inputMode="tel"
            autoComplete="tel"
            placeholder="010-0000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !busy && requestCode()}
            className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-lg outline-none focus:border-black"
          />
          <button
            type="button"
            disabled={busy || phone.trim().length < 10}
            onClick={requestCode}
            className="mt-4 w-full rounded-full bg-black py-3.5 font-bold text-white transition hover:bg-[#ff5c39] disabled:opacity-40"
          >
            {busy ? "발송 중…" : "인증번호 받기"}
          </button>
        </>
      ) : (
        <>
          <p className="text-sm text-neutral-500">
            <span className="font-bold text-black">{phone}</span>로 인증번호를 보냈어요.
          </p>
          {devCode && (
            <p className="mt-3 rounded-2xl bg-[#fff3d6] px-4 py-3 text-sm">
              개발 모드 인증번호: <span className="text-lg font-black tracking-widest">{devCode}</span>
              <span className="block text-xs text-neutral-500">실제 SMS 연결 전이라 화면에 표시됩니다. 운영에서는 표시되지 않아요.</span>
            </p>
          )}
          <label htmlFor="code" className="mt-4 block text-sm font-bold">인증번호 6자리</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            onKeyDown={(e) => e.key === "Enter" && !busy && verifyCode()}
            className="mt-2 w-full rounded-2xl border border-black/10 px-4 py-3 text-center text-2xl font-black tracking-[0.4em] outline-none focus:border-black"
          />
          <button
            type="button"
            disabled={busy || code.length !== 6}
            onClick={verifyCode}
            className="mt-4 w-full rounded-full bg-black py-3.5 font-bold text-white transition hover:bg-[#ff5c39] disabled:opacity-40"
          >
            {busy ? "확인 중…" : "로그인"}
          </button>
          <div className="mt-3 flex items-center justify-between text-sm">
            <button type="button" className="font-semibold text-neutral-500 underline" onClick={() => { setStep("phone"); setCode(""); setError(null); }}>
              번호 다시 입력
            </button>
            <button
              type="button"
              disabled={busy || resendLeft > 0}
              className="font-semibold underline disabled:no-underline disabled:opacity-40"
              onClick={requestCode}
            >
              {resendLeft > 0 ? `재발송 ${resendLeft}초 후` : "인증번호 재발송"}
            </button>
          </div>
        </>
      )}
      {error && <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</p>}
    </div>
  );
}
