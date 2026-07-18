"use client";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { TaskState } from "@/lib/domain";

export function HarnessBadge({ name }: { name: string }) {
  return (
    <Badge variant="outline" className="rounded-md bg-muted/60 font-mono text-[10.5px] font-medium text-muted-foreground">
      {name}
    </Badge>
  );
}

export function StatePill({ state, label }: { state: TaskState | "revising"; label?: string }) {
  const styles: Record<string, string> = {
    in_progress: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    revising: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
    needs_review: "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
    approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
  };
  const text: Record<string, string> = {
    in_progress: "in progress",
    revising: "revising",
    needs_review: "needs your review",
    approved: "approved",
  };
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium", styles[state])}>
      {(state === "in_progress" || state === "revising") && (
        <span className="size-1.5 animate-pulse rounded-full bg-current" />
      )}
      {label ?? text[state]}
    </span>
  );
}
