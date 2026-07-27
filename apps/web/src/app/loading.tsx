export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="h-8 w-56 rounded bg-muted" />
      <div className="h-32 rounded-xl bg-muted" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-40 rounded-xl bg-muted" />
        <div className="h-40 rounded-xl bg-muted" />
        <div className="h-40 rounded-xl bg-muted" />
      </div>
    </div>
  );
}
