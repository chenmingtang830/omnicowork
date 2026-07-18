"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";

export default function ArtifactsPage() {
  const { docs } = useStore();
  return (
    <div className="mx-auto max-w-2xl">
      <Crumbs items={[{ label: "Artifacts" }]} />
      <h1 className="mb-1 text-lg font-semibold tracking-tight">Artifacts</h1>
      <p className="mb-4 text-sm text-muted-foreground">Every output your agents have produced, versioned.</p>
      <div className="divide-y border-y">
        {docs.map((d) => (
          <Link key={d.id} href={`/artifacts/${d.id}`} className="flex items-center gap-3 py-3 text-sm hover:bg-muted/40">
            <Badge variant="outline" className="rounded-md bg-muted/60 text-[10px] uppercase tracking-wide text-muted-foreground">
              {d.kind}
            </Badge>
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
