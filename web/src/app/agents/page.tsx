"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Crumbs } from "@/components/crumbs";
import { HarnessBadge } from "@/components/bits";
import { HARNESSES, type AgentConfig, type Harness } from "@/lib/domain";
import { useStore } from "@/lib/store";
import { ChevronDown, Trash2 } from "lucide-react";

export default function AgentsPage() {
  const { agents, rules, addRule, updateRule, removeRule } = useStore();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <div>
        <Crumbs items={[{ label: "Agents" }]} />
        <h1 className="text-lg font-semibold tracking-tight">Agents</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Any harness omnigent can run. Auth and models come from your omnigent config — this page surfaces it.
        </p>
      </div>

      <section className="flex flex-col gap-3">
        {agents.map((a) => (
          <AgentCard key={a.harness} agent={a} />
        ))}
      </section>

      <section>
        <div className="mb-1 flex items-baseline gap-3">
          <h2 className="font-mono text-sm font-semibold">omnigent (auto)</h2>
          <span className="text-xs text-muted-foreground">meta-agent · routes across everything configured above</span>
        </div>
        <p className="mb-3 text-[13px] text-muted-foreground">
          Pick “omnigent (auto)” in the composer and these rules decide which agent gets the work. First match wins;
          no match falls back to claude-code.
        </p>
        <Card className="divide-y">
          {rules.map((r) => (
            <div key={r.id} className="flex items-center gap-2 p-3">
              <span className="text-xs text-muted-foreground">if the task mentions</span>
              <input
                value={r.match}
                onChange={(e) => updateRule(r.id, { match: e.target.value })}
                className="w-44 rounded-md border bg-background px-2 py-1 font-mono text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
              />
              <span className="text-xs text-muted-foreground">→</span>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs hover:bg-muted/60">
                  {r.harness} <ChevronDown className="size-3" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  {HARNESSES.map((h) => (
                    <DropdownMenuItem key={h} className="font-mono text-xs" onSelect={() => updateRule(r.id, { harness: h })}>
                      {h}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <button
                onClick={() => removeRule(r.id)}
                className="ml-auto rounded p-1 text-muted-foreground hover:bg-muted hover:text-destructive"
                aria-label="Remove rule"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
          <div className="p-3">
            <Button variant="outline" size="sm" onClick={addRule}>
              Add rule
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}

function AgentCard({ agent }: { agent: AgentConfig }) {
  const { saveAgent } = useStore();
  const [key, setKey] = useState("");
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2.5">
        <HarnessBadge name={agent.harness} />
        <DropdownMenu>
          <DropdownMenuTrigger
            className={
              "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium " +
              (agent.role === "reviewer"
                ? "bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300"
                : "bg-muted text-muted-foreground")
            }
          >
            {agent.role} <ChevronDown className="size-3" />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {(["worker", "reviewer"] as const).map((r) => (
              <DropdownMenuItem key={r} className="text-xs" onSelect={() => saveAgent(agent.harness, { role: r })}>
                {r}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span
          className={
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium " +
            (agent.connected
              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300")
          }
        >
          <span className="size-1.5 rounded-full bg-current" />
          {agent.connected
            ? agent.authKind === "subscription"
              ? "connected · subscription"
              : `connected · API key ${agent.apiKeyMasked}`
            : "needs auth"}
        </span>

        <div className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
          model
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs text-foreground hover:bg-muted/60">
              {agent.model} <ChevronDown className="size-3" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {agent.models.map((m) => (
                <DropdownMenuItem
                  key={m}
                  className="font-mono text-xs"
                  onSelect={() => saveAgent(agent.harness, { model: m })}
                >
                  {m}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {!agent.connected && (
        <div className="mt-3 flex items-center gap-2">
          <input
            type="password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Paste an API key (or run `omnigent setup` in a terminal)"
            className="w-full max-w-sm rounded-md border bg-background px-2.5 py-1.5 font-mono text-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          />
          <Button
            size="sm"
            disabled={key.length < 8}
            onClick={() => {
              saveAgent(agent.harness, {
                connected: true,
                authKind: "api-key",
                apiKeyMasked: `sk-…${key.slice(-4)}`,
              });
              setKey("");
            }}
          >
            Connect
          </Button>
        </div>
      )}
    </Card>
  );
}
