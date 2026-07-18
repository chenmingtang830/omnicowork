"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { HarnessBadge, StatePill } from "@/components/bits";
import { TaskAttrChips, TaskMenu } from "@/components/task-menu";
import type { Task, TaskState } from "@/lib/domain";

const COLUMNS: { state: TaskState; title: string }[] = [
  { state: "in_progress", title: "In progress" },
  { state: "needs_review", title: "Needs your review" },
  { state: "approved", title: "Approved" },
];

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>();
  const { projects, tasks } = useStore();
  const [view, setView] = useState<"board" | "list">("board");

  const project = projects.find((p) => p.id === id);
  if (!project) notFound();
  const mine = tasks.filter((t) => t.projectId === id);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Crumbs items={[{ label: "Projects", href: "/projects" }, { label: project.name }]} />
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold tracking-tight">{project.name}</h1>
          <div className="flex rounded-lg bg-muted p-0.5 text-xs">
            {(["board", "list"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={
                  "rounded-md px-3.5 py-1.5 capitalize " +
                  (view === v ? "bg-background font-semibold shadow-sm" : "text-muted-foreground")
                }
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === "board" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const items = mine.filter((t) => t.state === col.state);
            return (
              <section key={col.state}>
                <h2 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {col.title}
                  <span className="rounded-full bg-muted px-2 py-px text-[11px] font-medium">{items.length}</span>
                </h2>
                <div className="flex min-h-24 flex-col gap-2.5">
                  {items.map((t) => (
                    <TaskCard key={t.id} task={t} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Doc</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Assignee</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Due</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {mine.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <RowLink task={t}>{t.title}</RowLink>
                  </TableCell>
                  <TableCell>
                    <HarnessBadge name={t.harness} />
                  </TableCell>
                  <TableCell>
                    <StatePill state={t.state} />
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.assignee}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.priority}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{t.due ?? "—"}</TableCell>
                  <TableCell>
                    <TaskMenu task={t} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </div>
  );
}

function taskHref(t: Task): string | null {
  if (t.reviewId && t.state !== "approved") return `/reviews/${t.reviewId}`;
  if (t.state === "approved" && t.docId) return `/artifacts/${t.docId}`;
  return null;
}

function RowLink({ task, children }: { task: Task; children: React.ReactNode }) {
  const href = taskHref(task);
  return href ? (
    <Link href={href} className="font-medium hover:underline">
      {children}
    </Link>
  ) : (
    <span className="font-medium">{children}</span>
  );
}

function TaskCard({ task }: { task: Task }) {
  const href = taskHref(task);
  const body = (
    <Card className={"p-3.5 shadow-sm " + (href ? "transition-colors hover:border-primary/40" : "opacity-80")}>
      <div className="flex items-start gap-2">
        <h3 className="flex-1 text-[13.5px] font-semibold leading-snug tracking-tight">{task.title}</h3>
        <TaskMenu task={task} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <HarnessBadge name={task.harness} />
        <StatePill state={task.state} />
      </div>
      <TaskAttrChips task={task} />
      {task.state === "needs_review" && (
        <div className="mt-2 inline-block rounded-md bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-800 dark:bg-blue-950 dark:text-blue-300">
          Draft · assigned to you
        </div>
      )}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
