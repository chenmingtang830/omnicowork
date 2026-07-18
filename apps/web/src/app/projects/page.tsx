"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Crumbs } from "@/components/crumbs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStore } from "@/lib/store";
import { LayoutGrid, MoreHorizontal, Plus } from "lucide-react";

export default function ProjectsOverview() {
  const store = useStore();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editVal, setEditVal] = useState("");
  const [error, setError] = useState<string | null>(null);

  const visible = store.projects.filter((p) => !p.archived);

  async function create() {
    if (!name.trim()) return;
    await store.createProject(name.trim());
    setName("");
    setCreating(false);
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Crumbs items={[{ label: "Projects" }]} />
      <div className="mb-4 flex items-center gap-3">
        <h1 className="text-lg font-semibold tracking-tight">Projects</h1>
        <Button size="sm" variant="outline" className="ml-auto" onClick={() => setCreating((v) => !v)}>
          <Plus className="mr-1 size-3.5" /> New project
        </Button>
      </div>

      {creating && (
        <Card className="mb-4 flex items-center gap-2 p-3">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void create()}
            placeholder="project-name"
            className="flex-1 rounded-md border bg-background px-2.5 py-1.5 font-mono text-[13px]"
          />
          <Button size="sm" onClick={() => void create()} disabled={!name.trim()}>
            Create
          </Button>
        </Card>
      )}
      {error && <p className="mb-3 text-[12.5px] text-red-600">{error}</p>}

      <div className="grid gap-3 sm:grid-cols-2">
        {visible.map((p) => {
          const mine = store.tasks.filter((t) => t.projectId === p.id);
          const working = mine.filter((t) => t.state === "in_progress").length;
          const waiting = mine.filter((t) => t.state === "waiting").length;
          return (
            <Card key={p.id} className="p-4 transition-colors hover:border-primary/40">
              <div className="flex items-center gap-2">
                <LayoutGrid className="size-4 text-muted-foreground" />
                {editing === p.id ? (
                  <input
                    autoFocus
                    value={editVal}
                    onChange={(e) => setEditVal(e.target.value)}
                    onKeyDown={async (e) => {
                      if (e.key === "Enter") {
                        await store.patchProject(p.id, { name: editVal });
                        setEditing(null);
                      }
                      if (e.key === "Escape") setEditing(null);
                    }}
                    className="flex-1 rounded border bg-background px-1.5 py-0.5 text-sm font-medium"
                  />
                ) : (
                  <Link href={`/projects/${p.id}`} className="flex-1 font-medium hover:underline">
                    {p.name}
                  </Link>
                )}
                <DropdownMenu>
                  <DropdownMenuTrigger className="rounded p-1 text-muted-foreground hover:bg-muted" aria-label="Project menu">
                    <MoreHorizontal className="size-4" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="text-xs">
                    <DropdownMenuItem
                      onSelect={() => {
                        setEditing(p.id);
                        setEditVal(p.name);
                      }}
                    >
                      Rename
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => void store.patchProject(p.id, { archived: true })}>
                      Archive
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="text-red-600"
                      onSelect={async () => {
                        setError(null);
                        const ok = await store.deleteProject(p.id);
                        if (!ok) setError(`“${p.name}” isn't empty — move or settle its work first.`);
                      }}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
              {p.description && <p className="mt-1 text-[12px] text-muted-foreground">{p.description}</p>}
              <p className="mt-2 text-[12.5px] text-muted-foreground">
                {working} in progress
                {waiting > 0 && (
                  <>
                    {" · "}
                    <span className="font-medium text-blue-700 dark:text-blue-300">{waiting} waiting on you</span>
                  </>
                )}
                {" · "}
                {mine.length} total
              </p>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
