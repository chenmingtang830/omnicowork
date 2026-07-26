"use client";

import Link from "next/link";
import { notFound, useParams } from "next/navigation";
import { ExternalLink, LoaderCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Crumbs } from "@/components/crumbs";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import { OUTCOME_KINDS, type OutcomeKind } from "@omnicowork/core";

const STATUS_LABELS = {
  queued: "Queued",
  running: "Working",
  waiting: "Waiting for you",
  succeeded: "Finished",
  failed: "Needs attention",
  stopped: "Stopped",
} as const;

const WORK_STATUS_LABELS = {
  inbox: "Inbox",
  ready: "Ready",
  in_progress: "Doing",
  blocked: "Waiting",
  done: "Done",
} as const;

function MarkdownResult({ children }: { children: string }) {
  return (
    <ReactMarkdown
      components={{
        h1: (props) => <h3 className="mt-4 text-base font-semibold first:mt-0" {...props} />,
        h2: (props) => <h3 className="mt-4 text-sm font-semibold first:mt-0" {...props} />,
        h3: (props) => <h4 className="mt-3 text-sm font-semibold first:mt-0" {...props} />,
        p: (props) => <p className="my-2 leading-relaxed first:mt-0 last:mb-0" {...props} />,
        ul: (props) => <ul className="my-2 list-disc space-y-1 pl-5" {...props} />,
        ol: (props) => <ol className="my-2 list-decimal space-y-1 pl-5" {...props} />,
        code: (props) => (
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-[0.9em]" {...props} />
        ),
        a: (props) => (
          <a
            className="font-medium text-primary underline-offset-4 hover:underline"
            target="_blank"
            rel="noreferrer"
            {...props}
          />
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}

export default function WorkItemPage() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const item = store.workItems.find((value) => value.id === id);
  const workspace = item
    ? store.workspaces.find((value) => value.id === item.workspaceId)
    : undefined;
  const [resolution, setResolution] = useState<Record<string, string>>({});
  const [running, setRunning] = useState(false);
  const [steering, setSteering] = useState("");
  const [outcomeTitle, setOutcomeTitle] = useState("");
  const [outcomeUri, setOutcomeUri] = useState("");
  const [outcomeKind, setOutcomeKind] = useState<OutcomeKind>("document");
  const [runError, setRunError] = useState("");

  const activeAttemptIds = store.attempts
    .filter(
      (attempt) =>
        attempt.workItemId === id &&
        (attempt.status === "running" || attempt.status === "waiting")
    )
    .map((attempt) => attempt.id);
  const activeAttemptKey = activeAttemptIds.join(",");
  useEffect(() => {
    const attemptIds = activeAttemptKey ? activeAttemptKey.split(",") : [];
    if (!attemptIds.length) return;
    const refresh = () => {
      for (const attemptId of attemptIds) void store.refreshAttempt(attemptId);
    };
    refresh();
    const timer = window.setInterval(refresh, 2000);
    return () => window.clearInterval(timer);
  }, [activeAttemptKey, store]);

  if (!store.hydrated) {
    return <div className="mx-auto h-64 max-w-4xl animate-pulse rounded-xl bg-muted" />;
  }
  if (!item || !workspace) notFound();

  const attempts = store.attempts
    .filter((attempt) => attempt.workItemId === item.id)
    .sort((a, b) => b.ordinal - a.ordinal);
  const latestAttempt = attempts[0];
  const gates = store.gates.filter((gate) => gate.workItemId === item.id);
  const openGates = gates.filter((gate) => gate.status === "open");
  const decisions = store.decisions.filter((decision) => decision.workItemId === item.id);
  const outcomes = store.outcomes.filter((outcome) => outcome.workItemId === item.id);

  async function run() {
    setRunning(true);
    setRunError("");
    try {
      await store.runWorkItem(item!.id, "auto");
    } catch (cause) {
      setRunError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setRunning(false);
    }
  }

  async function addOutcome() {
    if (!outcomeTitle.trim()) return;
    await store.attachOutcome(item!.id, {
      kind: outcomeKind,
      title: outcomeTitle.trim(),
      uri: outcomeUri.trim() || undefined,
      attemptId: latestAttempt?.id,
    });
    setOutcomeTitle("");
    setOutcomeUri("");
  }

  return (
    <div className="mx-auto max-w-4xl">
      <Crumbs
        items={[
          { label: "Workspaces", href: "/workspaces" },
          { label: workspace.name, href: `/workspaces/${workspace.id}` },
          { label: item.title },
        ]}
      />

      <div className="mb-6 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <Input
            key={`${item.id}:title`}
            defaultValue={item.title}
            onBlur={(event) => {
              const title = event.currentTarget.value.trim();
              if (title && title !== item.title) void store.updateWorkItem(item.id, { title });
              if (!title) event.currentTarget.value = item.title;
            }}
            className="border-0 px-0 text-xl font-semibold shadow-none focus-visible:ring-0"
          />
          <p className="text-xs text-muted-foreground">{workspace.name}</p>
        </div>
        <select
          value={item.status}
          onChange={(event) =>
            void store.updateWorkItem(item.id, {
              status: event.target.value as keyof typeof WORK_STATUS_LABELS,
            })
          }
          className="h-9 rounded-md border bg-background px-3 text-sm"
          aria-label="Work status"
        >
          {Object.entries(WORK_STATUS_LABELS).map(([status, label]) => (
            <option key={status} value={status}>
              {label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        <Card className="p-4">
          <h2 className="mb-2 text-sm font-semibold">Request</h2>
          <Textarea
            key={`${item.id}:brief`}
            defaultValue={item.brief}
            onBlur={(event) => {
              if (event.currentTarget.value !== item.brief) {
                void store.updateWorkItem(item.id, { brief: event.currentTarget.value });
              }
            }}
            className="min-h-28 resize-none"
            placeholder="What should OmniCowork do?"
          />
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">Progress</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {!latestAttempt
                  ? "Not started"
                  : `${STATUS_LABELS[latestAttempt.status]} · run ${latestAttempt.ordinal}`}
              </p>
            </div>
            {latestAttempt?.rootSessionId && (
              <Button size="sm" variant="ghost" asChild>
                <Link href={`/sessions/${latestAttempt.rootSessionId}`}>
                  Open work <ExternalLink className="ml-1.5 size-3.5" />
                </Link>
              </Button>
            )}
            <Button
              size="sm"
              onClick={() => void run()}
              disabled={
                running ||
                latestAttempt?.status === "running" ||
                latestAttempt?.status === "waiting"
              }
            >
              {running ? (
                <LoaderCircle className="mr-1.5 size-3.5 animate-spin" />
              ) : latestAttempt ? (
                <RotateCcw className="mr-1.5 size-3.5" />
              ) : null}
              {running ? "Starting…" : latestAttempt ? "Run again" : "Start"}
            </Button>
          </div>

          {latestAttempt?.errorSummary && (
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
              {latestAttempt.errorSummary}
            </p>
          )}
          {runError && (
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
              {runError}
            </p>
          )}

          {latestAttempt?.rootSessionId &&
            (latestAttempt.status === "running" || latestAttempt.status === "waiting") && (
              <div className="mt-4 flex gap-2 border-t pt-4">
                <Input
                  value={steering}
                  onChange={(event) => setSteering(event.target.value)}
                  placeholder="Add context or change direction"
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!steering.trim()}
                  onClick={async () => {
                    await store.steerAttempt(latestAttempt.id, steering);
                    setSteering("");
                  }}
                >
                  Send
                </Button>
              </div>
            )}
        </Card>

        {openGates.length > 0 && (
          <Card className="border-amber-200 bg-amber-50/50 p-4">
            <h2 className="mb-3 text-sm font-semibold">Needs your input</h2>
            <div className="space-y-3">
              {openGates.map((gate) => (
                <div key={gate.id}>
                  <p className="text-sm">{gate.question}</p>
                  {gate.options.length > 0 ? (
                    <div className="mt-2 flex gap-2">
                      {gate.options.map((option) => (
                        <Button
                          key={option}
                          size="sm"
                          variant={option.toLowerCase() === "decline" ? "outline" : "default"}
                          onClick={() => void store.resolveGate(gate.id, option)}
                        >
                          {option}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <Input
                        value={resolution[gate.id] ?? ""}
                        onChange={(event) =>
                          setResolution((current) => ({
                            ...current,
                            [gate.id]: event.target.value,
                          }))
                        }
                        placeholder="Your answer"
                      />
                      <Button
                        size="sm"
                        onClick={() =>
                          void store.resolveGate(gate.id, resolution[gate.id] ?? "")
                        }
                        disabled={!resolution[gate.id]?.trim()}
                      >
                        Continue
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-4">
          <h2 className="text-sm font-semibold">Results</h2>
          <div className="mt-3 space-y-2">
            {outcomes.map((outcome) => (
              <div key={outcome.id} className="rounded-md border p-3 text-sm">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] uppercase">
                    {outcome.kind}
                  </span>
                  {outcome.uri ? (
                    <a href={outcome.uri} className="font-medium text-primary hover:underline">
                      {outcome.title}
                    </a>
                  ) : (
                    <span className="font-medium">{outcome.title}</span>
                  )}
                </div>
                {outcome.summary && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    <MarkdownResult>{outcome.summary}</MarkdownResult>
                  </div>
                )}
              </div>
            ))}
            {!outcomes.length && latestAttempt?.rootSessionId && (
              <Link
                href={`/sessions/${latestAttempt.rootSessionId}`}
                className="flex items-center gap-2 rounded-md border p-3 text-sm font-medium hover:bg-muted/40"
              >
                View the latest agent result
                <ExternalLink className="ml-auto size-3.5 text-muted-foreground" />
              </Link>
            )}
            {!outcomes.length && !latestAttempt && (
              <p className="text-xs text-muted-foreground">
                Results will appear here after the work starts.
              </p>
            )}
          </div>
        </Card>

        <details className="rounded-lg border bg-muted/20">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium">
            Technical details
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              run history and attached results
            </span>
          </summary>
          <div className="space-y-5 border-t p-4">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Run history
              </h3>
              <div className="space-y-2">
                {attempts.map((attempt) => (
                  <div key={attempt.id} className="flex items-center gap-2 rounded-md border p-3 text-xs">
                    <span className="font-semibold">Run {attempt.ordinal}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5">
                      {STATUS_LABELS[attempt.status]}
                    </span>
                    <span className="text-muted-foreground">
                      {attempt.provider} · {attempt.harness}
                    </span>
                    {attempt.rootSessionId && (
                      <Link
                        className="ml-auto text-primary hover:underline"
                        href={`/sessions/${attempt.rootSessionId}`}
                      >
                        Inspect
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {decisions.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Decisions
                </h3>
                {decisions.map((decision) => (
                  <p key={decision.id} className="text-xs text-muted-foreground">
                    {decision.resolution}
                  </p>
                ))}
              </div>
            )}

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Attach a result
              </h3>
              <div className="grid gap-2 sm:grid-cols-[auto_1fr_1fr_auto]">
                <select
                  value={outcomeKind}
                  onChange={(event) => setOutcomeKind(event.target.value as OutcomeKind)}
                  className="rounded-md border bg-background px-2 text-xs"
                >
                  {OUTCOME_KINDS.map((kind) => (
                    <option key={kind} value={kind}>
                      {kind}
                    </option>
                  ))}
                </select>
                <Input
                  value={outcomeTitle}
                  onChange={(event) => setOutcomeTitle(event.target.value)}
                  placeholder="Result title"
                />
                <Input
                  value={outcomeUri}
                  onChange={(event) => setOutcomeUri(event.target.value)}
                  placeholder="Optional path or URL"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void addOutcome()}
                  disabled={!outcomeTitle.trim()}
                >
                  Attach
                </Button>
              </div>
            </div>

            {latestAttempt?.rootSessionId &&
              (latestAttempt.status === "running" || latestAttempt.status === "waiting") && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void store.stopAttempt(latestAttempt.id)}
                >
                  Stop current run
                </Button>
              )}
          </div>
        </details>
      </div>
    </div>
  );
}
