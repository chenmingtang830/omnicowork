"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import type { CapabilityRef } from "@omnicowork/core";

const CAPABILITY_KINDS: CapabilityRef["kind"][] = ["mcp", "skill", "plugin"];

export default function CapabilitiesPage() {
  const store = useStore();
  const [packName, setPackName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [workspaceId, setWorkspaceId] = useState("");
  const [drafts, setDrafts] = useState<
    Record<string, { kind: CapabilityRef["kind"]; externalId: string }>
  >({});
  const [memberDrafts, setMemberDrafts] = useState<
    Record<string, { role: string; harnessRef: string }>
  >({});
  const teamsById = useMemo(
    () => new Map(store.teams.map((team) => [team.id, team])),
    [store.teams]
  );

  async function addCapability(packId: string) {
    const draft = drafts[packId];
    const pack = store.packs.find((value) => value.id === packId);
    if (!pack || !draft?.externalId.trim()) return;
    await store.updatePack(packId, {
      capabilityRefs: [
        ...pack.capabilityRefs,
        {
          provider: "omnigent",
          kind: draft.kind,
          externalId: draft.externalId.trim(),
          enabled: true,
        },
      ],
    });
    setDrafts((current) => ({
      ...current,
      [packId]: { kind: current[packId]?.kind ?? "mcp", externalId: "" },
    }));
  }

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-lg font-semibold tracking-tight">Capability assembly</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">
        Compose reusable teams and Workspace Packs. References stay portable; Omnigent remains the
        execution and capability provider.
      </p>

      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-4">
          <div>
            <h2 className="text-sm font-semibold">New agent team</h2>
            <p className="text-xs text-muted-foreground">A named roster for one Workspace.</p>
          </div>
          <Input
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            placeholder="Research and review"
          />
          <select
            value={workspaceId}
            onChange={(event) => setWorkspaceId(event.target.value)}
            className="h-9 w-full rounded-md border bg-background px-3 text-sm"
          >
            <option value="">No Workspace scope</option>
            {store.workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={!teamName.trim()}
            onClick={async () => {
              await store.createTeam(workspaceId, teamName.trim());
              setTeamName("");
            }}
          >
            Create team
          </Button>
        </Card>

        <Card className="space-y-3 p-4">
          <div>
            <h2 className="text-sm font-semibold">New Workspace Pack</h2>
            <p className="text-xs text-muted-foreground">
              A versioned combination of a team, MCPs, skills, plugins, and policies.
            </p>
          </div>
          <Input
            value={packName}
            onChange={(event) => setPackName(event.target.value)}
            placeholder="Product work"
          />
          <Button
            size="sm"
            disabled={!packName.trim()}
            onClick={async () => {
              await store.createPack(packName.trim());
              setPackName("");
            }}
          >
            Create pack
          </Button>
          <label className="inline-flex h-9 cursor-pointer items-center justify-center rounded-md border px-3 text-sm font-medium hover:bg-muted">
            Import Pack JSON
            <input
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                const document = JSON.parse(await file.text());
                await store.importPack(document);
                event.target.value = "";
              }}
            />
          </label>
        </Card>
      </div>

      <div className="space-y-4">
        {store.teams.map((team) => {
          const draft = memberDrafts[team.id] ?? { role: "worker", harnessRef: "" };
          return (
            <Card key={team.id} className="p-4">
              <div className="flex items-start gap-3">
                <div>
                  <h2 className="text-sm font-semibold">{team.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    Agent team · {team.members.length} members
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  disabled={
                    store.workspaces.some((workspace) => workspace.defaultTeamId === team.id) ||
                    store.packs.some((pack) => pack.teamRef === team.id)
                  }
                  onClick={() => void store.deleteTeam(team.id)}
                >
                  Remove team
                </Button>
              </div>
              <div className="mt-3 space-y-2">
                {team.members.map((member, index) => (
                  <div
                    key={`${member.role}:${member.harnessRef}:${index}`}
                    className="flex items-center gap-2 rounded-md border px-3 py-2 text-xs"
                  >
                    <Badge variant="secondary">{member.role}</Badge>
                    <span className="font-mono">{member.harnessRef}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto h-7"
                      onClick={() =>
                        void store.updateTeam(team.id, {
                          members: team.members.filter((_, value) => value !== index),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[140px_1fr_auto]">
                <Input
                  value={draft.role}
                  onChange={(event) =>
                    setMemberDrafts((current) => ({
                      ...current,
                      [team.id]: { ...draft, role: event.target.value },
                    }))
                  }
                  placeholder="Role"
                />
                <Input
                  value={draft.harnessRef}
                  onChange={(event) =>
                    setMemberDrafts((current) => ({
                      ...current,
                      [team.id]: { ...draft, harnessRef: event.target.value },
                    }))
                  }
                  placeholder="Omnigent agent or harness reference"
                />
                <Button
                  size="sm"
                  disabled={!draft.role.trim() || !draft.harnessRef.trim()}
                  onClick={async () => {
                    await store.updateTeam(team.id, {
                      members: [
                        ...team.members,
                        {
                          role: draft.role.trim(),
                          harnessRef: draft.harnessRef.trim(),
                          required: true,
                        },
                      ],
                    });
                    setMemberDrafts((current) => ({
                      ...current,
                      [team.id]: { role: "worker", harnessRef: "" },
                    }));
                  }}
                >
                  Add
                </Button>
              </div>
            </Card>
          );
        })}

        {store.packs.map((pack) => {
          const draft = drafts[pack.id] ?? { kind: "mcp" as const, externalId: "" };
          return (
            <Card key={pack.id} className="p-4">
              <div className="flex flex-wrap items-start gap-3">
                <div>
                  <h2 className="text-sm font-semibold">{pack.name}</h2>
                  <p className="text-xs text-muted-foreground">
                    Pack v{pack.version} · {pack.capabilityRefs.length} capabilities
                  </p>
                </div>
                <select
                  value={pack.teamRef ?? ""}
                  onChange={(event) =>
                    void store.updatePack(pack.id, { teamRef: event.target.value || null })
                  }
                  className="ml-auto h-8 rounded-md border bg-background px-2 text-xs"
                >
                  <option value="">No default team</option>
                  {store.teams.map((team) => (
                    <option key={team.id} value={team.id}>
                      {team.name}
                    </option>
                  ))}
                </select>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const document = await store.exportPack(pack.id);
                    const blob = new Blob([JSON.stringify(document, null, 2)], {
                      type: "application/json",
                    });
                    const url = URL.createObjectURL(blob);
                    const anchor = window.document.createElement("a");
                    anchor.href = url;
                    anchor.download = `${pack.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pack.json`;
                    anchor.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Export JSON
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={store.workspaces.some((workspace) => workspace.defaultPackId === pack.id)}
                  onClick={() => void store.deletePack(pack.id)}
                >
                  Remove pack
                </Button>
              </div>

              {pack.teamRef && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Team: {teamsById.get(pack.teamRef)?.name ?? pack.teamRef}
                </p>
              )}

              <div className="mt-3 space-y-2">
                {pack.capabilityRefs.map((capability, index) => (
                  <div
                    key={`${capability.kind}:${capability.externalId}:${index}`}
                    className="flex items-center gap-2 rounded-md border px-3 py-2 text-xs"
                  >
                    <Badge variant="secondary">{capability.kind}</Badge>
                    <span className="font-mono">{capability.externalId}</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="ml-auto h-7"
                      onClick={() =>
                        void store.updatePack(pack.id, {
                          capabilityRefs: pack.capabilityRefs.filter((_, value) => value !== index),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-[120px_1fr_auto]">
                <select
                  value={draft.kind}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [pack.id]: {
                        ...draft,
                        kind: event.target.value as CapabilityRef["kind"],
                      },
                    }))
                  }
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                >
                  {CAPABILITY_KINDS.map((kind) => (
                    <option key={kind}>{kind}</option>
                  ))}
                </select>
                <Input
                  value={draft.externalId}
                  onChange={(event) =>
                    setDrafts((current) => ({
                      ...current,
                      [pack.id]: { ...draft, externalId: event.target.value },
                    }))
                  }
                  placeholder="Omnigent capability ID or slug"
                />
                <Button size="sm" onClick={() => void addCapability(pack.id)}>
                  Add
                </Button>
              </div>
            </Card>
          );
        })}
        {store.packs.length === 0 && (
          <Card className="p-8 text-center text-sm text-muted-foreground">
            Create a Pack to assemble your first reusable execution setup.
          </Card>
        )}
      </div>
    </div>
  );
}
