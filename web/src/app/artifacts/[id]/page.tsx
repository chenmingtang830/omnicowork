"use client";

import { notFound, useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export default function ArtifactHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const { docs, reviews, sessions } = useStore();
  const doc = docs.find((d) => d.id === id);
  if (!doc) notFound();

  const versions = [...doc.drafts].sort((a, b) => b.n - a.n);

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div>
        <Crumbs
          items={[
            { label: "Artifacts", href: "/artifacts" },
            { label: doc.projectId, href: `/projects/${doc.projectId}` },
            { label: doc.title },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight">{doc.title}</h1>
          {doc.currentDraft && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              approved
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-col">
        {versions.map((v, i) => {
          const isCurrent = doc.currentDraft === v.n;
          const review = reviews.find((r) => r.docId === doc.id);
          const session = review ? sessions.find((s) => s.id === review.sessionId) : undefined;
          return (
            <div key={v.n} className="grid grid-cols-[24px_1fr] gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "mt-1 size-3 rounded-full border-[3px]",
                    isCurrent ? "border-emerald-600 bg-emerald-600" : "border-border bg-background"
                  )}
                />
                {i < versions.length - 1 && <span className="w-0.5 flex-1 bg-border" />}
              </div>
              <div className="pb-7">
                <span className="text-[13px] font-bold">Draft {v.n}</span>
                {isCurrent && (
                  <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    CURRENT
                  </span>
                )}
                <div className="mt-0.5 text-xs text-muted-foreground">
                  {isCurrent ? "approved by richard · " : ""}
                  {session ? `session ${session.id} · ${session.harness}` : "seeded"}
                  {!isCurrent && doc.currentDraft && doc.currentDraft > v.n ? " · superseded" : ""}
                  {v.amendments.length > 0 &&
                    ` · ${v.amendments.length} inline edit${v.amendments.length > 1 ? "s" : ""} by ${v.amendments[0].by}`}
                </div>
                <Card className="mt-2 p-3 text-[13px] text-muted-foreground">
                  {v.whatChanged.map((w, j) => (
                    <p key={j} className={j > 0 ? "mt-1" : ""}>
                      {w.doubt ? "⚠ " : ""}
                      {w.text}
                    </p>
                  ))}
                  {v.note && <p className="mt-1 text-emerald-700 dark:text-emerald-400">↳ {v.note}</p>}
                  {v.amendments.map((am, j) => (
                    <p key={`am-${j}`} className="mt-1 text-sky-700 dark:text-sky-400">
                      ✎ ¶{am.blockIndex + 1} edited inline by {am.by}
                    </p>
                  ))}
                </Card>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
