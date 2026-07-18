"use client";

import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DUE_PRESETS, LABELS, PRIORITIES, type Priority, type Task } from "@/lib/domain";
import { useStore } from "@/lib/store";

export function TaskMenu({ task }: { task: Task }) {
  const { updateTask, projects } = useStore();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        onClick={(e) => e.preventDefault()}
        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label="Edit task attributes"
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 text-xs" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuLabel className="text-[11px] text-muted-foreground">Task attributes</DropdownMenuLabel>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Assignee · {task.assignee}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={task.assignee} onValueChange={(v) => void updateTask(task.id, { assignee: v })}>
              {["richard", "teammate", "unassigned"].map((a) => (
                <DropdownMenuRadioItem key={a} value={a} className="text-xs">
                  {a}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Priority · {task.priority}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={task.priority}
              onValueChange={(v) => void updateTask(task.id, { priority: v as Priority })}
            >
              {PRIORITIES.map((p) => (
                <DropdownMenuRadioItem key={p} value={p} className="text-xs">
                  {p}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Due · {task.due ?? "none"}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={task.due ?? "none"}
              onValueChange={(v) => void updateTask(task.id, { due: v === "none" ? null : v })}
            >
              {["none", ...DUE_PRESETS].map((d) => (
                <DropdownMenuRadioItem key={d} value={d} className="text-xs">
                  {d}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Project · {task.projectId}</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={task.projectId}
              onValueChange={(v) => void updateTask(task.id, { projectId: v })}
            >
              {projects.filter((p) => !p.archived).map((p) => (
                <DropdownMenuRadioItem key={p.id} value={p.id} className="text-xs">
                  {p.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-[11px] text-muted-foreground">Labels</DropdownMenuLabel>
        {LABELS.map((l) => (
          <DropdownMenuCheckboxItem
            key={l}
            className="text-xs"
            checked={task.labels.includes(l)}
            onCheckedChange={(on) =>
              void updateTask(task.id, { labels: on ? [...task.labels, l] : task.labels.filter((x) => x !== l) })
            }
          >
            {l}
          </DropdownMenuCheckboxItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function TaskAttrChips({ task }: { task: Task }) {
  const prColor: Record<string, string> = {
    urgent: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300",
    high: "bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300",
    medium: "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300",
    low: "bg-muted text-muted-foreground",
  };
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
      {task.assignee !== "unassigned" && (
        <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">@{task.assignee}</span>
      )}
      {task.priority !== "none" && (
        <span className={`rounded-full px-2 py-0.5 font-medium ${prColor[task.priority]}`}>{task.priority}</span>
      )}
      {task.due && <span className="rounded-full bg-muted px-2 py-0.5 text-muted-foreground">due {task.due}</span>}
      {task.labels.map((l) => (
        <span key={l} className="rounded-full border px-2 py-0.5 text-muted-foreground">
          {l}
        </span>
      ))}
    </div>
  );
}
