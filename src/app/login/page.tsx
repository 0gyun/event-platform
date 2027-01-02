import Link from "next/link";

export default function LoginPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-20 text-center">
      <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ffe3d9] text-3xl">📱</span>
      <h1 className="mt-6 text-3xl font-black tracking-tight">전화번호로 로그인</h1>
      <p className="mt-3 leading-relaxed text-neutral-500">
        전화번호 OTP 로그인은 준비 중이에요.
        <br />
        지금은 로그인 없이 공연을 둘러보고 티켓을 선점할 수 있습니다.
      </p>
      <Link href="/" className="mt-8 rounded-full bg-black px-6 py-3 font-bold text-white">
        공연 둘러보기
      </Link>
    </main>
  );
}
