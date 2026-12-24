export default function ShowcaseLoadingSkeleton() {
  const cardPlaceholders = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
  const tabWidths = ['w-10', 'w-24', 'w-24', 'w-20', 'w-20', 'w-16'];

  return (
    <div
      className="min-h-screen w-full bg-[#FAFAFB] dark:bg-[#09090B]"
      aria-busy="true"
      aria-label="Loading showcase"
    >
      <header className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-[9px] bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-16 h-4 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
        </div>
        <div className="flex items-center gap-4">
          <div className="w-16 h-3.5 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-16 h-3.5 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-10 h-3.5 rounded-md bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-5 sm:px-8 lg:px-10 pt-14 sm:pt-16 pb-24">
        <div className="max-w-[680px]">
          <div className="w-72 sm:w-[440px] h-10 sm:h-12 rounded-2xl bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse" />
          <div className="mt-4 w-full max-w-[500px] h-4 rounded-md bg-zinc-100 dark:bg-white/[0.04] animate-pulse" />
          <div className="mt-2.5 w-60 h-3.5 rounded-md bg-zinc-100 dark:bg-white/[0.04] animate-pulse" />
        </div>

        <div className="mt-10 pb-3.5 border-b border-zinc-200/80 dark:border-white/[0.08] flex items-center gap-6">
          {tabWidths.map((widthClass, index) => (
            <div
              key={index}
              className={`${widthClass} h-4 rounded-md bg-zinc-200/60 dark:bg-white/[0.06] animate-pulse shrink-0`}
            />
          ))}
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {cardPlaceholders.map((key) => (
            <div key={key}>
              <div className="w-full aspect-[1200/630] rounded-[28px] bg-white dark:bg-[#131316] border border-zinc-200/80 dark:border-white/[0.08] p-5 flex gap-4">
                <div className="w-[36%] flex flex-col justify-between">
                  <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                  <div className="space-y-2">
                    <div className="w-4/5 h-4 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                    <div className="w-3/5 h-3.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                  </div>
                </div>
                <div className="flex-1 grid grid-cols-2 gap-2.5">
                  <div className="col-span-2 rounded-2xl bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                  <div className="rounded-2xl bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                  <div className="rounded-2xl bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
                </div>
              </div>
              <div className="mt-3.5 px-1 space-y-2">
                <div className="w-4/5 h-3.5 rounded-md bg-zinc-200/60 dark:bg-white/[0.06] animate-pulse" />
                <div className="w-2/5 h-3 rounded-md bg-zinc-100 dark:bg-white/[0.04] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
