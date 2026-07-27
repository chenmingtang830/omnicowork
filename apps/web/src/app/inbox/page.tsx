"use client";

import Link from "next/link";
import { CheckCircle2, ExternalLink, Inbox } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";

export default function InboxPage() {
  const store = useStore();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [resolving, setResolving] = useState("");
  const [error, setError] = useState("");
  const gates = store.gates.filter((gate) => gate.status === "open");
  const gatedWorkItemIds = new Set(gates.map((gate) => gate.workItemId));
  const otherBlocked = store.workItems.filter(
    (item) => item.status === "blocked" && !gatedWorkItemIds.has(item.id)
  );

  async function resolve(gateId: string, resolution: string) {
    setResolving(gateId);
    setError("");
    try {
      await store.resolveGate(gateId, resolution);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setResolving("");
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold tracking-tight">Needs your input</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Work continues on its own. It only comes here when a decision is required.
        </p>
      </div>

      {error && (
        <p className="mb-4 rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>
      )}

      {!gates.length && !otherBlocked.length ? (
        <div className="rounded-xl border border-dashed px-6 py-16 text-center">
          <CheckCircle2 className="mx-auto size-7 text-emerald-600" />
          <h2 className="mt-3 text-sm font-semibold">Nothing needs you</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            You can leave OmniCowork running and return when this inbox changes.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {gates.map((gate) => {
            const item = store.workItems.find((value) => value.id === gate.workItemId);
            const workspace = item
              ? store.workspaces.find((value) => value.id === item.workspaceId)
              : undefined;
            return (
              <Card key={gate.id} className="p-4">
                <div className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-800">
                    <Inbox className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs text-muted-foreground">
                        {workspace?.name} · {item?.title ?? "Work item"}
                      </p>
                      {item && (
                        <Link
                          href={`/work-items/${item.id}`}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-primary"
                        >
                          Context <ExternalLink className="size-3" />
                        </Link>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-medium leading-relaxed">{gate.question}</p>
                    {gate.options.length > 0 ? (
                      <div className="mt-3 flex gap-2">
                        {gate.options.map((option) => (
                          <Button
                            key={option}
                            size="sm"
                            variant={option.toLowerCase() === "decline" ? "outline" : "default"}
                            disabled={resolving === gate.id}
                            onClick={() => void resolve(gate.id, option)}
                          >
                            {option}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-3 flex gap-2">
                        <Input
                          value={answers[gate.id] ?? ""}
                          onChange={(event) =>
                            setAnswers((current) => ({
                              ...current,
                              [gate.id]: event.target.value,
                            }))
                          }
                          placeholder="Your answer"
                        />
                        <Button
                          size="sm"
                          disabled={!answers[gate.id]?.trim() || resolving === gate.id}
                          onClick={() => void resolve(gate.id, answers[gate.id] ?? "")}
                        >
                          Continue
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}

          {otherBlocked.map((item) => {
            const workspace = store.workspaces.find((value) => value.id === item.workspaceId);
            return (
              <Link key={item.id} href={`/work-items/${item.id}`}>
                <Card className="flex items-center gap-3 p-4 transition-colors hover:border-primary/40">
                  <span className="grid size-8 place-items-center rounded-full bg-amber-100">
                    <Inbox className="size-4 text-amber-800" />
                  </span>
                  <div>
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {workspace?.name} · waiting for attention
                    </p>
                  </div>
                  <ExternalLink className="ml-auto size-3.5 text-muted-foreground" />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
