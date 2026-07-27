"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { Crumbs } from "@/components/crumbs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  WorkView,
  WorkViewToggle,
  useWorkViewMode,
} from "@/components/work-view";
import { useStore } from "@/lib/store";

export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const workspace = store.workspaces.find((value) => value.id === id);
  const [omnigentProjectId, setOmnigentProjectId] = useState("");
  const [bindingError, setBindingError] = useState("");
  const [view, setView] = useWorkViewMode();
  const runtimeWorkspaceRef = useRef<HTMLInputElement>(null);
  const omnigentHostIdRef = useRef<HTMLInputElement>(null);
  const attemptsByItem = useMemo(
    () =>
      store.attempts.reduce<Record<string, number>>((counts, attempt) => {
        counts[attempt.workItemId] = (counts[attempt.workItemId] ?? 0) + 1;
        return counts;
      }, {}),
    [store.attempts]
  );
  if (!store.hydrated) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }
  if (!workspace) notFound();

  const items = store.workItems.filter((item) => item.workspaceId === workspace.id);

  return (
    <div>
      <Crumbs items={[{ label: "Workspaces", href: "/workspaces" }, { label: workspace.name }]} />
      <div className="mb-4 flex items-start gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">{workspace.name}</h1>
          <p className="text-xs text-muted-foreground">
            {items.length} item{items.length === 1 ? "" : "s"}
            {items.some((item) => item.status === "blocked") ? " · waiting on you" : ""}
          </p>
        </div>
        <div className="ml-auto">
          <WorkViewToggle value={view} onChange={setView} />
        </div>
      </div>

      <WorkView
        items={items}
        workspaces={store.workspaces}
        attemptsByItem={attemptsByItem}
        mode={view}
        onMove={(itemId, status) => store.updateWorkItem(itemId, { status })}
      />

      <details className="mt-8 rounded-lg border bg-muted/20">
        <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
          Advanced settings
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            execution, team, and capabilities
          </span>
        </summary>
        <div className="space-y-5 border-t p-4">
          {workspace.bindingStatus !== "bound" && (
            <div>
              <h2 className="text-sm font-semibold">Execution connection</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Usually OmniCowork creates this automatically. Enter an ID only to reuse an existing
                Omnigent Project.
              </p>
              <div className="mt-3 flex gap-2">
                <Input
                  value={omnigentProjectId}
                  onChange={(event) => setOmnigentProjectId(event.target.value)}
                  placeholder="Optional existing Project ID"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    setBindingError("");
                    try {
                      await store.bindWorkspace(
                        workspace.id,
                        omnigentProjectId.trim() || undefined
                      );
                    } catch (error) {
                      setBindingError(error instanceof Error ? error.message : String(error));
                    }
                  }}
                >
                  Connect
                </Button>
              </div>
              {bindingError && <p className="mt-2 text-xs text-red-600">{bindingError}</p>}
            </div>
          )}

          <div>
            <h2 className="text-sm font-semibold">Local folder</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              The folder agents may use for this Workspace. Host selection is optional.
            </p>
            <div className="mt-3 grid gap-2 md:grid-cols-[1fr_1fr_auto]">
              <Input
                ref={runtimeWorkspaceRef}
                defaultValue={workspace.runtimeWorkspace ?? ""}
                placeholder="/absolute/path/to/workspace"
              />
              <Input
                ref={omnigentHostIdRef}
                defaultValue={workspace.omnigentHostId ?? ""}
                placeholder="Optional host ID"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void store.updateWorkspace(workspace.id, {
                    runtimeWorkspace: runtimeWorkspaceRef.current?.value.trim() || null,
                    omnigentHostId: omnigentHostIdRef.current?.value.trim() || null,
                  })
                }
              >
                Save
              </Button>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold">Default team</h2>
              <select
                value={workspace.defaultTeamId ?? ""}
                onChange={(event) =>
                  void store.updateWorkspace(workspace.id, {
                    defaultTeamId: event.target.value || null,
                  })
                }
                className="mt-2 h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Automatic</option>
                {store.teams
                  .filter((team) => !team.workspaceId || team.workspaceId === workspace.id)
                  .map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <h2 className="text-sm font-semibold">Capability pack</h2>
              <select
                value={workspace.defaultPackId ?? ""}
                onChange={(event) =>
                  void store.updateWorkspace(workspace.id, {
                    defaultPackId: event.target.value || null,
                  })
                }
                className="mt-2 h-9 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="">Default capabilities</option>
                {store.packs.map((pack) => (
                  <option key={pack.id} value={pack.id}>
                    {pack.name} · v{pack.version}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Link href="/skills" className="inline-block text-xs font-medium text-primary">
            Manage capabilities →
          </Link>
        </div>
      </details>
    </div>
  );
}
