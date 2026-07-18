"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { HarnessBadge } from "@/components/bits";
import type { Session, SessionFile, TranscriptMsg } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { CircleStop, FileText, ShieldCheck, Table2, Users } from "lucide-react";
import { FilePreview } from "@/components/file-preview";

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const session = store.sessions.find((s) => s.id === Number(id));

  const [input, setInput] = useState("");
  const [tab, setTab] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [note, setNote] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const transcriptLen = session?.transcript.length ?? 0;
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [transcriptLen]);

  if (!session) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        {store.connected ? "Session not found (demo state resets when the server restarts)." : "Connecting to the OmniCowork server…"}
      </p>
    );
  }

  const archived = session.status === "archived";
  const working = session.status === "working";
  const activeFile: SessionFile | undefined =
    session.files.find((f) => f.path === tab) ?? session.files[0];
  const children = store.tasks.filter(
    (t) => store.sessions.find((s) => s.id === t.sessionId)?.parentSessionId === session.id
  );

  async function send() {
    if (!input.trim() || archived) return;
    const text = input.trim();
    setInput("");
    await store.sendMessage(session!.id, text);
  }

  async function doSave() {
    const files = Object.entries(checked).filter(([, v]) => v).map(([k]) => k);
    if (files.length === 0) return;
    await store.saveToArtifacts(session!.id, files, note || undefined);
    setSaving(false);
  }

  function openSave() {
    setChecked(Object.fromEntries(session!.files.map((f) => [f.path, true])));
    setNote("");
    setSaving(true);
  }

  return (
    <div className="grid h-[calc(100svh-3rem)] gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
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
          <div className="mb-2 flex flex-wrap items-center gap-2.5">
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
              {working ? "agent working" : archived ? "archived · saved" : "waiting on you"}
            </span>
            <span className="ml-auto inline-flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <Users className="size-3.5" /> {session.participants.join(", ")} · shared session
            </span>
          </div>
          {children.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className="text-muted-foreground">subagents:</span>
              {children.map((t) => (
                <Link
                  key={t.id}
                  href={`/sessions/${t.sessionId}`}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium hover:bg-muted"
                >
                  {t.title.replace(/^Research: /, "")}
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      t.state === "in_progress" ? "animate-pulse bg-amber-500" : t.state === "waiting" ? "bg-blue-500" : "bg-emerald-600"
                    )}
                  />
                </Link>
              ))}
            </div>
          )}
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
              <div ref={endRef} />
            </div>
          </ScrollArea>

          <div className="border-t p-3">
            {archived ? (
              <p className="px-1 text-[12.5px] text-muted-foreground">
                This session is archived and read-only.{" "}
                {session.artifactLinks && Object.values(session.artifactLinks)[0] && (
                  <>
                    <Link href={`/artifacts/${Object.values(session.artifactLinks)[0]}`} className="underline">
                      View the artifact
                    </Link>{" "}
                    and “Continue working” there to start a fresh session with this history imported.
                  </>
                )}
              </p>
            ) : (
              <>
                <Textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder={working ? "Say it now — the agent finishes its current action, then responds…" : "Reply, redirect, or ask for anything…"}
                  className="min-h-16 resize-none text-[13.5px]"
                />
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" onClick={() => void send()} disabled={!input.trim()}>
                    Send
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => void store.askReviewer(session.id)}>
                    <ShieldCheck className="mr-1 size-3.5" /> Ask reviewer
                  </Button>
                  {working && (
                    <Button size="sm" variant="ghost" onClick={() => void store.stopAgent(session.id)}>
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

      {/* ---------------- files panel ---------------- */}
      <div className="flex min-h-0 flex-col">
        <div className="mb-[42px] hidden xl:block" />
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <header className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Files
            <span className="normal-case tracking-normal">
              {archived ? "· saved" : session.files.length ? "· live" : "· none yet"}
            </span>
            {!archived && session.files.length > 0 && (
              <Button size="sm" className="ml-auto h-7 bg-emerald-700 text-xs hover:bg-emerald-800" onClick={openSave}>
                Complete &amp; save to Artifacts
              </Button>
            )}
            {archived && session.artifactLinks && (
              <span className="ml-auto flex gap-2">
                {Object.entries(session.artifactLinks).map(([path, aid]) => (
                  <Link key={aid} href={`/artifacts/${aid}`} className="text-[11px] font-medium normal-case text-emerald-700 underline dark:text-emerald-400">
                    {path} →
                  </Link>
                ))}
              </span>
            )}
          </header>

          {session.files.length > 1 && (
            <div className="flex gap-1 border-b bg-muted/30 px-2 pt-1.5">
              {session.files.map((f) => (
                <button
                  key={f.path}
                  onClick={() => setTab(f.path)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-t-md border border-b-0 px-3 py-1.5 text-[12px]",
                    activeFile?.path === f.path ? "bg-card font-semibold" : "border-transparent text-muted-foreground hover:bg-muted"
                  )}
                >
                  {f.path.endsWith(".csv") ? <Table2 className="size-3" /> : <FileText className="size-3" />}
                  {f.path}
                </button>
              ))}
            </div>
          )}

          <ScrollArea className="min-h-0 flex-1">
            <div className="p-5">
              {activeFile ? (
                <FilePreview file={activeFile} />
              ) : (
                <p className="text-[13px] text-muted-foreground">
                  No files yet — the worker writes deliverables into <code className="font-mono text-[12px]">artifacts/</code> as it goes.
                </p>
              )}
            </div>
          </ScrollArea>

          {saving && (
            <div className="border-t bg-muted/30 p-3.5">
              <div className="mb-2 text-[12px] font-semibold">Save to Artifacts</div>
              <div className="flex flex-col gap-1.5">
                {session.files.map((f) => (
                  <label key={f.path} className="flex items-center gap-2 text-[12.5px]">
                    <input
                      type="checkbox"
                      checked={checked[f.path] ?? false}
                      onChange={(e) => setChecked({ ...checked, [f.path]: e.target.checked })}
                    />
                    <span className="font-mono">{f.path}</span>
                  </label>
                ))}
              </div>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="One-line note for this version…"
                className="mt-2 w-full rounded-md border bg-background px-2.5 py-1.5 text-[12.5px]"
              />
              <div className="mt-2 flex gap-2">
                <Button size="sm" className="bg-emerald-700 hover:bg-emerald-800" onClick={() => void doSave()}>
                  Save
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSaving(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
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
