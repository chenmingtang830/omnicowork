"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";

export default function DocsPage() {
  const { docs } = useStore();
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-4 text-lg font-semibold tracking-tight">Docs</h1>
      <div className="divide-y border-y">
        {docs.map((d) => (
          <Link key={d.id} href={`/docs/${d.id}`} className="flex items-center gap-3 py-3 text-sm hover:bg-muted/40">
            <span className="flex-1 truncate font-medium">{d.title}</span>
            <span className="text-xs text-muted-foreground">{d.projectId}</span>
            <span className="text-xs text-muted-foreground">
              {d.currentDraft ? `v${d.currentDraft} current` : `Draft ${d.drafts.at(-1)?.n} pending`}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
