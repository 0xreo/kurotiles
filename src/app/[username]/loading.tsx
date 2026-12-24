export default function ProfileLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-white dark:bg-[#09090B]" aria-busy="true" aria-label="Loading profile">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-[9px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-16 h-4 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
        </div>
        <div className="flex items-center gap-4">
          <div className="w-14 h-3.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-14 h-3.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
          <div className="w-10 h-3.5 rounded-md bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
        </div>
      </div>

      <main className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-10 pt-8 lg:pt-10 pb-24">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-16 items-start">
          <aside className="w-full lg:w-[340px] lg:shrink-0 flex flex-col items-start">
            <div className="w-[104px] h-[104px] lg:w-[148px] lg:h-[148px] rounded-full bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
            <div className="mt-5 lg:mt-7 w-48 lg:w-56 h-8 lg:h-10 rounded-xl bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
            <div className="mt-3 w-full max-w-[290px] h-4 rounded-md bg-zinc-100 dark:bg-white/[0.04] animate-pulse" />
            <div className="mt-2 w-4/5 max-w-[230px] h-4 rounded-md bg-zinc-100 dark:bg-white/[0.04] animate-pulse" />
          </aside>

          <section className="w-full flex-1 min-w-0">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5 auto-rows-[156px] lg:auto-rows-[176px]">
              <div className="col-span-2 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-1 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-1 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-1 row-span-2 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-1 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-2 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-1 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
              <div className="col-span-2 row-span-1 rounded-[26px] bg-zinc-100 dark:bg-white/[0.06] animate-pulse" />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
