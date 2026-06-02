export default function Home() {
  const rainbowBands = [
    "bg-red-500",
    "bg-orange-400",
    "bg-yellow-300",
    "bg-green-500",
    "bg-sky-500",
    "bg-violet-600",
  ];

  return (
    <main className="relative flex min-h-screen flex-1 items-center justify-center overflow-hidden bg-white px-6 py-12 text-slate-950 sm:px-10">
      <div className="absolute inset-x-0 top-0 grid h-4 grid-cols-6">
        {rainbowBands.map((band) => (
          <div key={band} className={band} />
        ))}
      </div>

      <div className="absolute -left-28 top-20 h-72 w-72 rounded-full border-[34px] border-red-500 sm:h-96 sm:w-96 sm:border-[44px]" />
      <div className="absolute -left-20 top-28 h-56 w-56 rounded-full border-[34px] border-orange-400 sm:h-80 sm:w-80 sm:border-[44px]" />
      <div className="absolute -left-12 top-36 h-40 w-40 rounded-full border-[34px] border-yellow-300 sm:h-64 sm:w-64 sm:border-[44px]" />
      <div className="absolute -right-24 bottom-14 h-72 w-72 rounded-full border-[34px] border-green-500 sm:h-96 sm:w-96 sm:border-[44px]" />
      <div className="absolute -right-16 bottom-24 h-56 w-56 rounded-full border-[34px] border-sky-500 sm:h-80 sm:w-80 sm:border-[44px]" />
      <div className="absolute -right-8 bottom-32 h-40 w-40 rounded-full border-[34px] border-violet-600 sm:h-64 sm:w-64 sm:border-[44px]" />

      <section className="relative z-10 mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        <p className="mb-5 rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-bold uppercase tracking-[0.22em] text-slate-700 shadow-sm">
          DC Pride 2026
        </p>
        <h1 className="text-7xl font-black uppercase leading-none tracking-normal text-slate-950 sm:text-8xl lg:text-9xl">
          Gay Cards
        </h1>
        <div className="mt-8 grid h-5 w-full max-w-2xl grid-cols-6 overflow-hidden rounded-full shadow-lg shadow-slate-200/80">
          {rainbowBands.map((band) => (
            <div key={`line-${band}`} className={band} />
          ))}
        </div>
        <h2 className="mt-8 text-4xl font-extrabold uppercase leading-tight tracking-normal text-slate-900 sm:text-6xl">
          DC Pride 2026
        </h2>
      </section>
    </main>
  );
}
