import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-col items-center px-4 py-16 text-center">
      <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-[#ffe3d9] text-3xl">📱</span>
      <h1 className="mt-6 text-3xl font-black tracking-tight">전화번호로 로그인</h1>
      <p className="mt-3 leading-relaxed text-neutral-500">
        비밀번호 없이 인증번호로 로그인해요.
      </p>
      <div className="mt-8 flex w-full justify-center">
        <LoginForm />
      </div>
    </main>
  );
}
