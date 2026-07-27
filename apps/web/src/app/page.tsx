"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  WorkView,
  WorkViewToggle,
  useWorkViewMode,
} from "@/components/work-view";
import { useStore } from "@/lib/store";

function titleFromRequest(request: string) {
  const firstLine = request.split("\n").find((line) => line.trim())?.trim() ?? request;
  return firstLine.length > 80 ? `${firstLine.slice(0, 77)}…` : firstLine;
}

export default function MyWorkPage() {
  const store = useStore();
  const activeWorkspaces = useMemo(
    () => store.workspaces.filter((workspace) => !workspace.archived),
    [store.workspaces]
  );
  const [request, setRequest] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useWorkViewMode();
  const effectiveWorkspaceId = activeWorkspaces.some(
    (workspace) => workspace.id === workspaceId
  )
    ? workspaceId
    : activeWorkspaces[0]?.id ?? "";

  const attemptsByItem = useMemo(
    () =>
      store.attempts.reduce<Record<string, number>>((counts, attempt) => {
        counts[attempt.workItemId] = (counts[attempt.workItemId] ?? 0) + 1;
        return counts;
      }, {}),
    [store.attempts]
  );

  async function startWork() {
    const prompt = request.trim();
    if (!effectiveWorkspaceId || !prompt) return;
    let saved = false;
    setSubmitting(true);
    setError("");
    try {
      const item = await store.createWorkItem(
        effectiveWorkspaceId,
        titleFromRequest(prompt),
        prompt
      );
      saved = true;
      await store.runWorkItem(item.id, "auto");
      setRequest("");
    } catch (cause) {
      if (saved) setRequest("");
      const message = cause instanceof Error ? cause.message : String(cause);
      setError(
        saved
          ? `Your work was saved, but it could not start: ${message}`
          : message
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-10">
      <div className="pt-7 text-center md:pt-12">
        <p className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.24em] text-primary">
          Local · durable · yours
        </p>
        <h1 className="text-4xl font-black tracking-[-0.035em] text-foreground md:text-5xl">
          What are we working on?
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
          Describe the work. OmniCowork will organize it, run it, and keep the result.
        </p>
      </div>

      <Card className="relative mx-auto max-w-3xl overflow-hidden border-primary/25 bg-card/95 p-3 shadow-[0_24px_70px_-35px_hsl(var(--primary)/0.4)] backdrop-blur">
        <div className="absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <Textarea
          autoFocus
          value={request}
          onChange={(event) => setRequest(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void startWork();
            }
          }}
          placeholder="Ask for anything: fix a bug, research a question, prepare a document…"
          className="min-h-32 resize-none border-0 bg-transparent px-3 pt-4 text-base leading-7 shadow-none placeholder:text-muted-foreground/70 focus-visible:ring-0"
        />
        <div className="flex items-center gap-2 border-t border-primary/10 px-1 pt-3">
          {activeWorkspaces.length ? (
            <select
              value={effectiveWorkspaceId}
              onChange={(event) => setWorkspaceId(event.target.value)}
              className="max-w-56 rounded-full border border-primary/15 bg-secondary px-3 py-1.5 text-xs font-medium text-secondary-foreground outline-none focus:ring-2 focus:ring-ring/30"
              aria-label="Workspace"
            >
              {activeWorkspaces.map((workspace) => (
                  <option key={workspace.id} value={workspace.id}>
                    {workspace.name}
                  </option>
                ))}
            </select>
          ) : (
            <Link href="/workspaces" className="text-xs font-medium text-primary hover:underline">
              Create your first Workspace
            </Link>
          )}
          <span className="hidden text-[11px] text-muted-foreground sm:block">
            ⌘ Enter to start
          </span>
          <Button
            size="icon"
            className="ml-auto size-9 rounded-full"
            onClick={() => void startWork()}
            disabled={!effectiveWorkspaceId || !request.trim() || submitting}
            aria-label="Start work"
          >
            <ArrowUp className="size-4" />
          </Button>
        </div>
        {error && (
          <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}{" "}
            <span className="font-medium">Open it below to retry.</span>
          </p>
        )}
      </Card>

      {store.runtimeStatus === "offline" && (
        <div className="mx-auto -mt-5 max-w-3xl rounded-xl border border-[hsl(var(--warning)/0.25)] bg-[hsl(var(--warning-soft))] px-4 py-3 text-xs text-[hsl(var(--warning))]">
          <span className="font-semibold">Execution is paused.</span>{" "}
          {store.runtimeMessage} Work you submit is still saved and can be retried when the
          runtime returns.
        </div>
      )}

      <section>
        <div className="mb-4 flex items-end border-b border-primary/10 pb-3">
          <div>
            <p className="mb-1 font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-primary">
              Work ledger
            </p>
            <h2 className="font-ledger text-xl font-black tracking-tight">Your work</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Running, waiting, and completed work across every Workspace.
            </p>
          </div>
          <div className="ml-auto">
            <WorkViewToggle value={view} onChange={setView} />
          </div>
        </div>
        <WorkView
          items={store.workItems}
          workspaces={store.workspaces}
          attemptsByItem={attemptsByItem}
          mode={view}
          showWorkspace
          onMove={(itemId, status) => store.updateWorkItem(itemId, { status })}
        />
      </section>
    </div>
  );
}
