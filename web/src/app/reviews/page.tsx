"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { HarnessBadge, StatePill } from "@/components/bits";

export default function ReviewsPage() {
  const { reviews, docs, sessions } = useStore();
  const open = reviews.filter((r) => r.status !== "approved");
  const done = reviews.filter((r) => r.status === "approved");

  const Row = ({ id }: { id: number }) => {
    const r = reviews.find((x) => x.id === id)!;
    const doc = docs.find((d) => d.id === r.docId)!;
    const s = sessions.find((x) => x.id === r.sessionId);
    return (
      <Link href={`/reviews/${r.id}`} className="flex items-center gap-3 py-3 text-sm hover:bg-muted/40">
        {s && <HarnessBadge name={s.harness} />}
        <span className="flex-1 truncate font-medium">{doc.title}</span>
        <span className="text-xs text-muted-foreground">Draft {r.draftN}</span>
        <StatePill state={r.status === "approved" ? "approved" : r.status === "revising" ? "revising" : "needs_review"} />
      </Link>
    );
  };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <section>
        <h1 className="mb-2 text-lg font-semibold tracking-tight">Reviews</h1>
        <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Waiting on you</h2>
        <div className="divide-y border-y">
          {open.length === 0 && <p className="py-4 text-sm text-muted-foreground">Nothing waiting on you.</p>}
          {open.map((r) => (
            <Row key={r.id} id={r.id} />
          ))}
        </div>
      </section>
      {done.length > 0 && (
        <section>
          <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Done</h2>
          <div className="divide-y border-y">
            {done.map((r) => (
              <Row key={r.id} id={r.id} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
