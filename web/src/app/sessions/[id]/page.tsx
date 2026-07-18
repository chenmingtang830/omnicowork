"use client";

import { useState } from "react";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { HarnessBadge } from "@/components/bits";
import type { Block, TranscriptMsg } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { CircleStop, ShieldCheck, Users } from "lucide-react";

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const session = store.sessions.find((s) => s.id === Number(id));
  if (!session) notFound();

  const [input, setInput] = useState("");
  const archived = session.status === "archived";
  const working = session.status === "working";

  function send() {
    if (!input.trim() || archived) return;
    store.sendMessage(session!.id, input.trim());
    setInput("");
  }
  function save() {
    store.saveToArtifacts(session!.id, "Saved from session after teammate + reviewer feedback.");
  }

  return (
    <div className="grid h-[calc(100svh-3rem)] gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
      {/* ---------------- thread ---------------- */}
      <div className="flex min-h-0 flex-col">
        <div>
          <Crumbs
            items={[
              { label: "Projects", href: "/projects" },
              { label: session.projectId, href: `/projects/${session.projectId}` },
              { label: `session ${session.id}` },
            ]}
          />
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <h1 className="text-[16px] font-semibold tracking-tight">{session.title}</h1>
            <HarnessBadge name={session.harness} />
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                working && "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                session.status === "waiting" && "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300",
                archived && "bg-muted text-muted-foreground"
              )}
            >
              {working && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
              {working ? "agent working" : archived ? `archived · saved as v${session.savedVersion}` : "waiting on you"}
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <Users className="size-3.5" /> richard, sarah · shared session
            </span>
          </div>
        </div>

        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <ScrollArea className="min-h-0 flex-1">
            <div className="flex flex-col gap-3.5 p-4">
              {session.transcript.map((m, i) => (
                <Msg key={i} m={m} />
              ))}
              {working && (
                <div className="flex items-center gap-2 self-start rounded-xl bg-muted px-3 py-2 text-[12px] text-muted-foreground">
                  <span className="size-1.5 animate-pulse rounded-full bg-current" /> {session.harness} is working…
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="border-t p-3">
            {archived ? (
              <p className="px-1 text-[12.5px] text-muted-foreground">
                This session is archived and read-only.{" "}
                <Link href={`/artifacts/${session.artifactId}`} className="underline">
                  View the artifact
                </Link>{" "}
                and “Continue working” there to start a fresh session with this history imported.
              </p>
            ) : (
              <>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                  placeholder={working ? "Say it now — the agent finishes its current action, then responds…" : "Reply, redirect, or ask for anything…"}
                  className="min-h-16 resize-none text-[13.5px]"
                />
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" onClick={send} disabled={!input.trim()}>
                    Send
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => store.askReviewer(session!.id)}>
                    <ShieldCheck className="mr-1 size-3.5" /> Ask reviewer
                  </Button>
                  {working && (
                    <Button size="sm" variant="ghost" onClick={() => store.stopAgent(session!.id)}>
                      <CircleStop className="mr-1 size-3.5" /> Stop
                    </Button>
                  )}
                  <span className="ml-auto text-[11px] text-muted-foreground">
                    messages queue — they never break the agent&apos;s stride
                  </span>
                </div>
              </>
            )}
          </div>
        </Card>
      </div>

      {/* ---------------- artifact panel ---------------- */}
      <div className="flex min-h-0 flex-col">
        <div className="mb-[42px] hidden xl:block" />
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Artifact
            <span className="normal-case tracking-normal">{session.panel ? "· live" : "· not started"}</span>
            {!archived && session.panel && (
              <Button size="sm" className="ml-auto h-7 bg-emerald-700 text-xs hover:bg-emerald-800" onClick={save}>
                Complete &amp; save to Artifacts
              </Button>
            )}
            {archived && (
              <Link href={`/artifacts/${session.artifactId}`} className="ml-auto text-[11px] font-medium normal-case text-emerald-700 underline dark:text-emerald-400">
                saved as v{session.savedVersion} →
              </Link>
            )}
          </header>
          <ScrollArea className="min-h-0 flex-1">
            <div className="p-5">
              {session.panel ? (
                <PanelDoc blocks={session.panel} />
              ) : (
                <p className="text-[13px] text-muted-foreground">The worker drafts here as it goes — nothing yet.</p>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}

function Msg({ m }: { m: TranscriptMsg }) {
  if (m.role === "system")
    return <div className="text-center text-[11px] text-muted-foreground">— {m.text} —</div>;
  const mine = m.role === "you";
  const tone =
    m.role === "worker"
      ? "bg-muted"
      : m.role === "reviewer"
        ? "bg-violet-50 dark:bg-violet-950/50"
        : m.role === "teammate"
          ? "bg-emerald-50 dark:bg-emerald-950/40"
          : "bg-primary/10";
  return (
    <div className={cn("max-w-[85%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed", tone, mine ? "self-end" : "self-start")}>
      <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{m.who}</div>
      {m.text}
    </div>
  );
}

function PanelDoc({ blocks }: { blocks: Block[] }) {
  return (
    <div className="font-serif text-[14.5px] leading-[1.65]">
      {blocks.map((b, i) =>
        b.kind === "h" ? (
          <h4 key={i} className="mb-1.5 mt-4 text-[15px] font-semibold first:mt-0">
            {b.text}
          </h4>
        ) : (
          <p key={i} className="mb-3">
            {b.text}
          </p>
        )
      )}
    </div>
  );
}
