export function PageSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div aria-hidden="true" className="flex animate-pulse flex-col gap-6">
        <div className="h-8 w-48 rounded-lg bg-muted" />
        <div className="divide-y rounded-xl border bg-card">
          {[0, 1, 2].map((row) => (
            <div key={row} className="p-4">
              <div className="h-6 w-2/3 rounded-lg bg-muted" />
            </div>
          ))}
        </div>
      </div>
      <p className="sr-only">Đang tải…</p>
    </div>
  );
}
