export default function AdminLoading() {
  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto animate-pulse space-y-6">
      <div className="h-9 w-56 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          />
        ))}
      </div>
      <div className="h-72 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900" />
    </div>
  );
}
