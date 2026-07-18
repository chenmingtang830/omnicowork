"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { AUTO_AGENT, BRIEF_PROMPT, HARNESSES, type Harness } from "@/lib/domain";
import { useStore } from "@/lib/store";
import { HarnessBadge, StatePill } from "@/components/bits";
import Link from "next/link";

export default function HomePage() {
  const router = useRouter();
  const { projects, tasks, dispatchTask } = useStore();
  const [prompt, setPrompt] = useState(BRIEF_PROMPT);
  const [mode, setMode] = useState<"chat" | "cowork">("cowork");
  const [agentSel, setAgentSel] = useState<string>(AUTO_AGENT);
  const [projectId, setProjectId] = useState("acme-research");

  const active = tasks.filter((t) => t.state !== "approved").slice(0, 5);

  function send() {
    if (!prompt.trim()) return;
    dispatchTask(prompt.trim(), projectId, agentSel === AUTO_AGENT ? "auto" : (agentSel as Harness));
    router.push(`/projects/${projectId}`);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-10 pt-[9vh]">
      <h1 className="text-balance text-center font-serif text-3xl font-medium tracking-tight md:text-4xl">
        What should we work on, Richard?
      </h1>

      <Card className="overflow-hidden shadow-sm">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the work…"
          className="min-h-20 resize-none border-0 px-4 pt-4 text-[14.5px] shadow-none focus-visible:ring-0"
        />
        <div className="flex flex-wrap items-center gap-2 px-3 pb-3 pt-1">
          <div className="flex rounded-lg bg-muted p-0.5 text-xs">
            {(["chat", "cowork"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={
                  "rounded-md px-3 py-1.5 capitalize " +
                  (mode === m ? "bg-background font-semibold shadow-sm" : "text-muted-foreground")
                }
              >
                {m}
              </button>
            ))}
          </div>

          <Picker label="project" value={projectId} options={projects.map((p) => p.id)} onSelect={setProjectId} />
          <Picker label="agent" value={agentSel} options={[AUTO_AGENT, ...HARNESSES]} onSelect={setAgentSel} mono />

          <Button onClick={send} className="ml-auto">
            Send
          </Button>
        </div>
      </Card>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Active</h2>
        <div className="divide-y border-y">
          {active.map((t) => (
            <Link
              key={t.id}
              href={t.reviewId ? `/reviews/${t.reviewId}` : `/projects/${t.projectId}`}
              className="flex items-center gap-3 py-3 text-sm hover:bg-muted/40"
            >
              <HarnessBadge name={t.harness} />
              <span className="flex-1 truncate">{t.title}</span>
              <StatePill state={t.state} />
              <span className="w-10 text-right text-xs text-muted-foreground">{t.startedAgo}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function Picker({
  label,
  value,
  options,
  onSelect,
  mono,
}: {
  label: string;
  value: string;
  options: string[];
  onSelect: (v: string) => void;
  mono?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted/60">
        {label} <b className={(mono ? "font-mono " : "") + "font-semibold text-foreground"}>{value}</b>
        <ChevronDown className="size-3" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {options.map((o) => (
          <DropdownMenuItem key={o} onSelect={() => onSelect(o)} className={mono ? "font-mono text-xs" : "text-xs"}>
            {o}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
