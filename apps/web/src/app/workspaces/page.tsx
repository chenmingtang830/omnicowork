"use client";

import Link from "next/link";
import { useState } from "react";
import { Crumbs } from "@/components/crumbs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { LayoutGrid, Plus } from "lucide-react";

export default function WorkspacesPage() {
  const store = useStore();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");

  async function create() {
    if (!name.trim()) return;
    await store.createWorkspace(name.trim());
    setName("");
    setCreating(false);
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Crumbs items={[{ label: "Workspaces" }]} />
      <div className="mb-4 flex items-center gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Workspaces</h1>
          <p className="text-xs text-muted-foreground">
            Keep related work, context, and results together.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="ml-auto"
          onClick={() => setCreating((value) => !value)}
        >
          <Plus className="mr-1 size-3.5" /> New workspace
        </Button>
      </div>

      {creating && (
        <Card className="mb-4 flex gap-2 p-3">
          <Input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && void create()}
            placeholder="Product launch"
          />
          <Button size="sm" onClick={() => void create()}>
            Create
          </Button>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {store.workspaces
          .filter((workspace) => !workspace.archived)
          .map((workspace) => {
            const items = store.workItems.filter((item) => item.workspaceId === workspace.id);
            const blocked = items.filter((item) => item.status === "blocked").length;
            return (
              <Link key={workspace.id} href={`/workspaces/${workspace.id}`}>
                <Card className="h-full p-4 transition-colors hover:border-primary/40">
                  <div className="flex items-center gap-2">
                    <LayoutGrid className="size-4 text-muted-foreground" />
                    <span className="font-medium">{workspace.name}</span>
                    {blocked > 0 && (
                      <span className="ml-auto rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                        {blocked} waiting
                      </span>
                    )}
                  </div>
                  {workspace.description && (
                    <p className="mt-1 text-xs text-muted-foreground">{workspace.description}</p>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {items.length} work items
                    {blocked ? ` · ${blocked} waiting on you` : ""}
                  </p>
                </Card>
              </Link>
            );
          })}
      </div>
    </div>
  );
}
