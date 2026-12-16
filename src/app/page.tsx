import { HomeWorkspace } from "@/components/HomeWorkspace";

export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <header className="mb-8 text-center sm:mb-10">
        <h1 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight text-[#F0E6D2] sm:text-4xl">
          LoL Maç Analizörü
        </h1>
        <p className="mx-auto mt-2.5 max-w-xl text-sm leading-relaxed text-[#8C9AB0] sm:text-base">
          Maç verilerini incele, tek tıkla yapay zekaya yorumlat.
        </p>
      </header>

      <HomeWorkspace />
    </main>
  );
}
