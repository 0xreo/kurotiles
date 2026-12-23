export default function AdminLoadingSkeleton() {
  const rowPlaceholders = ['r1', 'r2', 'r3', 'r4', 'r5'];

  return (
    <div
      className="min-h-screen w-full bg-[#FAFAFB]"
      aria-busy="true"
      aria-label="Loading admin console"
    >
      <header className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-[9px] bg-zinc-200/70 animate-pulse" />
          <div className="w-16 h-4 rounded-md bg-zinc-200/70 animate-pulse" />
          <div className="w-14 h-5 rounded-full bg-zinc-200/70 animate-pulse" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-20 h-8 rounded-full bg-zinc-200/60 animate-pulse" />
          <div className="w-12 h-3.5 rounded-md bg-zinc-200/60 animate-pulse" />
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-8 pb-20">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="rounded-[22px] bg-white border border-black/6 p-5 space-y-2.5"
            >
              <div className="w-24 h-3.5 rounded-md bg-zinc-100 animate-pulse" />
              <div className="w-16 h-8 rounded-lg bg-zinc-100 animate-pulse" />
            </div>
          ))}
        </div>

        <div className="mt-6 w-56 h-10 rounded-2xl bg-zinc-200/60 animate-pulse" />

        <section className="mt-4 rounded-[24px] bg-white border border-black/6 overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-zinc-100 flex items-center justify-between gap-3">
            <div className="w-full max-w-md h-9 rounded-xl bg-zinc-100 animate-pulse" />
            <div className="w-20 h-3.5 rounded-md bg-zinc-100 animate-pulse" />
          </div>

          <div className="divide-y divide-zinc-100">
            {rowPlaceholders.map((key) => (
              <div
                key={key}
                className="p-4 sm:px-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-zinc-100 animate-pulse shrink-0" />
                  <div className="space-y-2">
                    <div className="w-36 h-4 rounded-md bg-zinc-100 animate-pulse" />
                    <div className="w-48 h-3 rounded-md bg-zinc-100 animate-pulse" />
                  </div>
                </div>
                <div className="w-20 h-7 rounded-full bg-zinc-100 animate-pulse" />
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
