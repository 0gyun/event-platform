import { CreateForm } from "@/components/create-form";

export default function CreatePage() {
  return (
    <main id="main" className="bg-[#fffdf5]">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Create an invite</h1>
        <p className="mt-3 text-lg text-neutral-500">
          공연 정보를 입력하면 오른쪽에 초대장이 실시간으로 만들어져요.
        </p>
        <div className="mt-10">
          <CreateForm />
        </div>
      </div>
    </main>
  );
}
