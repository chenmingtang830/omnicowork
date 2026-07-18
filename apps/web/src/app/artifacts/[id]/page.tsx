"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Play } from "lucide-react";
import { FilePreview } from "@/components/file-preview";

export default function ArtifactPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const artifact = store.artifacts.find((d) => d.id === id);

  if (!artifact) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        {store.connected ? "Artifact not found." : "Connecting to the OmniCowork server…"}
      </p>
    );
  }

  const versions = [...artifact.versions].sort((a, b) => b.n - a.n);
  const latest = versions[0];
  const previewPath = artifact.kind === "dataset" ? `${artifact.id}.csv` : `${artifact.id}.md`;

  async function continueWorking() {
    const sessionId = await store.continueWorking(artifact!.id);
    router.push(`/sessions/${sessionId}`);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <Crumbs
          items={[
            { label: "Artifacts", href: "/artifacts" },
            { label: artifact.projectId, href: `/projects/${artifact.projectId}` },
            { label: artifact.title },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight">{artifact.title}</h1>
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            v{latest.n} current
          </span>
          <Button size="sm" variant="outline" className="ml-auto" onClick={() => void continueWorking()}>
            <Play className="mr-1 size-3.5" /> Continue working
          </Button>
        </div>
        <p className="mt-1 text-[12.5px] text-muted-foreground">
          Continuing opens a fresh session with v{latest.n} and its history imported — the old sessions stay archived
          and readable.
        </p>
      </div>

      <Card className="overflow-hidden">
        <header className="border-b bg-muted/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Current · v{latest.n}
        </header>
        <div className="p-5">
          <FilePreview file={{ path: previewPath, content: latest.content }} />
        </div>
      </Card>

      <div>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">History</h2>
        <div className="flex flex-col">
          {versions.map((v, i) => (
            <div key={v.n} className="grid grid-cols-[24px_1fr] gap-3">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "mt-1 size-3 rounded-full border-[3px]",
                    i === 0 ? "border-emerald-600 bg-emerald-600" : "border-border bg-background"
                  )}
                />
                {i < versions.length - 1 && <span className="w-0.5 flex-1 bg-border" />}
              </div>
              <div className="pb-6">
                <span className="text-[13px] font-bold">v{v.n}</span>
                <span className="ml-2 text-xs text-muted-foreground">
                  saved by {v.savedBy} ·{" "}
                  <Link href={`/sessions/${v.sessionId}`} className="underline">
                    session {v.sessionId}
                  </Link>
                </span>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{v.note}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
