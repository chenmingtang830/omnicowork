"use client";

import Link from "next/link";
import { LayoutGrid, List } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import type { WorkItem, WorkItemStatus, Workspace } from "@omnicowork/core";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export type WorkViewMode = "board" | "list";
const VIEW_STORAGE_KEY = "omnicowork.work-view";
const VIEW_CHANGE_EVENT = "omnicowork:work-view";

const COLUMNS: { status: WorkItemStatus; label: string }[] = [
  { status: "inbox", label: "Inbox" },
  { status: "ready", label: "Ready" },
  { status: "in_progress", label: "Doing" },
  { status: "blocked", label: "Waiting" },
  { status: "done", label: "Done" },
];

const labelFor = (status: WorkItemStatus) =>
  COLUMNS.find((column) => column.status === status)?.label ?? status;

const statusDot: Record<WorkItemStatus, string> = {
  inbox: "bg-muted-foreground/45",
  ready: "bg-primary/55",
  in_progress: "bg-primary",
  blocked: "bg-[hsl(var(--warning))]",
  done: "bg-[hsl(var(--success))]",
  cancelled: "bg-destructive",
};

export function useWorkViewMode() {
  const view = useSyncExternalStore<WorkViewMode>(
    (notify) => {
      window.addEventListener("storage", notify);
      window.addEventListener(VIEW_CHANGE_EVENT, notify);
      return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(VIEW_CHANGE_EVENT, notify);
      };
    },
    () => {
      const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
      return saved === "list" ? "list" : "board";
    },
    () => "board"
  );

  const update = (next: WorkViewMode) => {
    window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    window.dispatchEvent(new Event(VIEW_CHANGE_EVENT));
  };

  return [view, update] as const;
}

export function WorkViewToggle({
  value,
  onChange,
}: {
  value: WorkViewMode;
  onChange: (value: WorkViewMode) => void;
}) {
  return (
    <div className="flex rounded-lg border border-primary/10 bg-card/80 p-0.5 shadow-sm">
      <Button
        size="sm"
        variant={value === "board" ? "secondary" : "ghost"}
        className="h-7 gap-1.5 px-2.5"
        onClick={() => onChange("board")}
      >
        <LayoutGrid className="size-3.5" /> Board
      </Button>
      <Button
        size="sm"
        variant={value === "list" ? "secondary" : "ghost"}
        className="h-7 gap-1.5 px-2.5"
        onClick={() => onChange("list")}
      >
        <List className="size-3.5" /> List
      </Button>
    </div>
  );
}

export function WorkView({
  items,
  workspaces,
  attemptsByItem,
  mode,
  showWorkspace = false,
  onMove,
}: {
  items: WorkItem[];
  workspaces: Workspace[];
  attemptsByItem: Record<string, number>;
  mode: WorkViewMode;
  showWorkspace?: boolean;
  onMove?: (itemId: string, status: WorkItemStatus) => void | Promise<void>;
}) {
  const [draggingId, setDraggingId] = useState<string>();
  const visible = [...items]
    .filter((item) => item.status !== "cancelled")
    .sort((a, b) => b.updatedAt - a.updatedAt);

  if (!visible.length) {
    return (
      <div className="rounded-xl border border-dashed border-primary/25 bg-card/45 px-4 py-16 text-center text-sm text-muted-foreground">
        Nothing here yet. Describe some work above and OmniCowork will take it from there.
      </div>
    );
  }

  if (mode === "list") {
    return (
      <div className="divide-y overflow-hidden rounded-xl border border-primary/10 bg-card/80 shadow-sm">
        {visible.map((item) => {
          const workspace = workspaces.find((value) => value.id === item.workspaceId);
          return (
            <div
              key={item.id}
              className="group flex items-center gap-3 border-l-[3px] border-l-transparent px-4 py-3 transition-colors hover:border-l-primary hover:bg-accent/55"
            >
              <Link
                href={`/work-items/${item.id}`}
                className="min-w-0 flex flex-1 items-center gap-3 py-0.5 text-sm"
              >
                <span className="min-w-0 flex-1 truncate font-medium">{item.title}</span>
                {showWorkspace && (
                  <span className="hidden text-xs text-muted-foreground md:block">
                    {workspace?.name}
                  </span>
                )}
                {attemptsByItem[item.id] ? (
                  <span className="hidden w-12 text-right text-xs text-muted-foreground sm:block">
                    {attemptsByItem[item.id]} run{attemptsByItem[item.id] === 1 ? "" : "s"}
                  </span>
                ) : null}
              </Link>
              <select
                value={item.status}
                onChange={(event) =>
                  void onMove?.(item.id, event.target.value as WorkItemStatus)
                }
                className="rounded-full border border-primary/10 bg-secondary px-2.5 py-1 text-[11px] text-secondary-foreground outline-none"
                aria-label={`Status for ${item.title}`}
              >
                {COLUMNS.map((column) => (
                  <option key={column.status} value={column.status}>
                    {column.label}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
      {COLUMNS.map((column) => {
        const columnItems = visible.filter((item) => item.status === column.status);
        return (
          <section
            key={column.status}
            className="rounded-xl border border-border/75 bg-muted/55 p-2.5 md:min-h-48"
            onDragOver={(event) => {
              if (onMove) event.preventDefault();
            }}
            onDrop={(event) => {
              event.preventDefault();
              const itemId = event.dataTransfer.getData("text/omnicowork-item");
              if (itemId) void onMove?.(itemId, column.status);
              setDraggingId(undefined);
            }}
          >
            <h2 className="mb-2.5 flex items-center gap-2 px-1 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
              <span className={`size-1.5 rounded-full ${statusDot[column.status]}`} />
              {column.label}
              <span className="ml-auto font-mono font-medium text-muted-foreground/75">
                {columnItems.length}
              </span>
            </h2>
            <div className="space-y-2">
              {columnItems.map((item) => {
                const workspace = workspaces.find((value) => value.id === item.workspaceId);
                return (
                  <Card
                    key={item.id}
                    draggable={Boolean(onMove)}
                    onDragStart={(event) => {
                      setDraggingId(item.id);
                      event.dataTransfer.effectAllowed = "move";
                      event.dataTransfer.setData("text/omnicowork-item", item.id);
                    }}
                    onDragEnd={() => setDraggingId(undefined)}
                    className={`border-l-[3px] border-l-primary/55 p-3 transition-all hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-[0_12px_28px_-18px_hsl(var(--primary)/0.5)] ${
                      draggingId === item.id ? "opacity-50" : ""
                    }`}
                  >
                    <Link href={`/work-items/${item.id}`} className="block">
                      <h3 className="text-sm font-semibold leading-snug">{item.title}</h3>
                      {showWorkspace && workspace && (
                        <p className="mt-2 text-[11px] text-muted-foreground">{workspace.name}</p>
                      )}
                      {attemptsByItem[item.id] ? (
                        <p className="mt-2 text-[10px] uppercase text-muted-foreground">
                          {attemptsByItem[item.id]} run{attemptsByItem[item.id] === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </Link>
                    <select
                      value={item.status}
                      onChange={(event) =>
                        void onMove?.(item.id, event.target.value as WorkItemStatus)
                      }
                      className="mt-3 w-full rounded-full border-0 bg-secondary/70 px-2 py-1 text-[10px] font-medium text-secondary-foreground outline-none"
                      aria-label={`Status for ${item.title}`}
                    >
                      {COLUMNS.map((next) => (
                        <option key={next.status} value={next.status}>
                          {next.label}
                        </option>
                      ))}
                    </select>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
