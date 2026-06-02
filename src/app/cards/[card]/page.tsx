type CardPageProps = {
  params: Promise<{
    card: string;
  }>;
};

export default async function CardPage({ params }: CardPageProps) {
  const { card } = await params;

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center bg-white px-6 py-12 text-slate-950">
      <section className="flex w-full max-w-3xl flex-col items-center text-center">
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.22em] text-slate-600">
          Gay Cards
        </p>
        <h1 className="text-6xl font-black uppercase leading-none tracking-normal text-slate-950 sm:text-8xl">
          Card
        </h1>
        <div className="mt-8 flex aspect-square w-full max-w-xs items-center justify-center rounded-full border-8 border-slate-950 bg-yellow-300 shadow-xl shadow-slate-200 sm:max-w-sm">
          <h1 className="font-mono text-8xl font-black leading-none text-slate-950 sm:text-9xl">
            {card}
          </h1>
        </div>
      </section>
    </main>
  );
}
