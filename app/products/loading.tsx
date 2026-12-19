export default function ProductsLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-10 animate-pulse space-y-8">
      <div className="h-44 rounded-3xl bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="lg:col-span-2 h-11 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-11 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-11 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-11 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3"
          >
            <div className="h-52 bg-slate-200 dark:bg-slate-800 rounded-xl" />
            <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-4 w-1/2 bg-slate-200 dark:bg-slate-800 rounded" />
            <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
          </div>
        ))}
      </div>
    </div>
  );
}
