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
import { HarnessBadge, StatePill } from "@/components/bits";
import type { Amendment, Block, Segment, Session } from "@/lib/domain";
import { cn } from "@/lib/utils";
import { Pencil } from "lucide-react";

export default function ReviewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const store = useStore();
  const review = store.reviews.find((r) => r.id === Number(id));
  if (!review) notFound();
  const doc = store.docs.find((d) => d.id === review.docId)!;
  const session = store.sessions.find((s) => s.id === review.sessionId)!;
  const draft = doc.drafts.find((d) => d.n === review.draftN)!;

  const [anchor, setAnchor] = useState<string | null>(null);
  const [comment, setComment] = useState("Where does this come from? Primary source or cut it.");
  const [editing, setEditing] = useState<number | null>(null);

  const busy = review.status === "revising";
  const approved = review.status === "approved";
  const readOnly = busy || approved;

  function sendBack() {
    if (!anchor) return;
    store.requestChanges(review!.id, { anchor, text: comment });
    setAnchor(null);
  }
  function approve() {
    store.approve(review!.id);
    router.push(`/artifacts/${doc.id}`);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex max-w-3xl flex-col gap-4">
        {/* layer 1: status */}
        <div>
          <Crumbs
            items={[
              { label: "Projects", href: "/projects" },
              { label: doc.projectId, href: `/projects/${doc.projectId}` },
              { label: `Review · Draft ${review.draftN}` },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-semibold tracking-tight">{doc.title}</h1>
            <StatePill
              state={approved ? "approved" : busy ? "revising" : "needs_review"}
              label={approved ? `Draft ${review.draftN} approved` : busy ? "revising" : `Draft ${review.draftN} · needs your review`}
            />
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-0.5 font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {session.status === "working" && <span className="size-1.5 animate-pulse rounded-full bg-current" />}
              from session {session.id} · {session.harness} · {session.status === "idle" ? "closed" : "still warm"}
            </span>
            → assigned to <b className="text-foreground">you</b>
          </div>
        </div>

        {busy && (
          <Card className="flex items-center gap-3 border-amber-200 bg-amber-50 p-3.5 text-[13px] font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
            <span className="size-2 animate-pulse rounded-full bg-current" />
            Session {session.id} woke up — revising with your comment in context…
          </Card>
        )}

        {/* layer 2: what changed */}
        <Card className="overflow-hidden">
          <header className="border-b bg-muted/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            What changed
            <span className="ml-2 normal-case tracking-normal text-muted-foreground/80">
              · Draft {draft.n} {draft.n === 1 ? "(new doc)" : `vs Draft ${draft.n - 1}`}
            </span>
          </header>
          <ul className="flex flex-col gap-2 p-4 text-sm">
            {draft.whatChanged.map((w, i) => (
              <li
                key={i}
                className={
                  w.doubt
                    ? "rounded-lg bg-amber-50 px-3 py-2 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                    : "pl-3"
                }
              >
                {w.doubt && <b>⚠ </b>}
                {w.text}
              </li>
            ))}
            {draft.amendments.length > 0 && (
              <li className="rounded-lg bg-sky-50 px-3 py-2 text-sky-900 dark:bg-sky-950 dark:text-sky-200">
                ✎ {draft.amendments.length} inline edit{draft.amendments.length > 1 ? "s" : ""} by richard — merged on
                approve.
              </li>
            )}
          </ul>
        </Card>

        {/* layer 3: the draft */}
        <Card className="overflow-hidden">
          <header className="flex items-center border-b bg-muted/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Draft {draft.n}
            {!readOnly && (
              <span className="ml-auto normal-case tracking-normal text-muted-foreground/80">
                hover a paragraph to edit it yourself · click the highlight to send it back
              </span>
            )}
          </header>
          <div className="p-5">
            <DraftBody
              blocks={draft.blocks}
              amendments={draft.amendments}
              editing={editing}
              onEditStart={readOnly ? undefined : setEditing}
              onEditSave={(idx, text) => {
                store.inlineEdit(review!.id, idx, text);
                setEditing(null);
              }}
              onEditCancel={() => setEditing(null)}
              onFlagClick={readOnly ? undefined : (t) => setAnchor(t)}
            />

            {(anchor || review.comment) && (
              <Card className="mt-4 max-w-xl border-primary/50 p-3.5 text-[13px] shadow-sm">
                <div className="mb-1 text-xs font-semibold">
                  richard <span className="font-normal text-muted-foreground">· on “{anchor ?? review.comment?.anchor}”</span>
                </div>
                {anchor ? (
                  <>
                    <Textarea value={comment} onChange={(e) => setComment(e.target.value)} className="min-h-16 text-[13px]" />
                    <div className="mt-2.5 flex gap-2">
                      <Button size="sm" variant="destructive" onClick={sendBack}>
                        Request changes
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setAnchor(null)}>
                        Cancel
                      </Button>
                    </div>
                  </>
                ) : (
                  <p>{review.comment?.text}</p>
                )}
              </Card>
            )}

            {draft.note && (
              <div className="mt-4 max-w-xl rounded-r-lg border-l-2 border-emerald-600 bg-emerald-50 px-3.5 py-2.5 text-[13px] dark:bg-emerald-950">
                <b>Draft {draft.n} note:</b> {draft.note}
              </div>
            )}
          </div>
        </Card>

        {/* actions */}
        {!approved && (
          <Card className="sticky bottom-4 z-10 flex items-center gap-2.5 bg-background p-3.5 shadow-md">
            <Button onClick={approve} disabled={busy} className="bg-emerald-700 hover:bg-emerald-800">
              Approve
            </Button>
            <Button variant="outline" disabled={busy || !!anchor} onClick={() => setAnchor("(general)")}>
              Request changes
            </Button>
            <Button variant="ghost" disabled={busy}>
              Comment
            </Button>
            <span className="ml-auto text-[11.5px] text-muted-foreground">external-facing docs need 1 approval</span>
          </Card>
        )}
        {approved && (
          <div className="text-sm text-muted-foreground">
            Approved — <Link className="underline" href={`/artifacts/${doc.id}`}>view the artifact&apos;s history</Link>.
          </div>
        )}
      </div>

      <SessionRail session={session} />
    </div>
  );
}

function DraftBody({
  blocks,
  amendments,
  editing,
  onEditStart,
  onEditSave,
  onEditCancel,
  onFlagClick,
}: {
  blocks: Block[];
  amendments: Amendment[];
  editing: number | null;
  onEditStart?: (idx: number) => void;
  onEditSave: (idx: number, text: string) => void;
  onEditCancel: () => void;
  onFlagClick?: (text: string) => void;
}) {
  return (
    <div className="max-w-[66ch] font-serif text-[15.5px] leading-[1.65]">
      {blocks.map((b, i) => {
        if (b.kind === "h")
          return (
            <h4 key={i} className="mb-1.5 mt-4 text-base font-semibold first:mt-0">
              {b.text}
            </h4>
          );
        const amendment = amendments.find((a) => a.blockIndex === i);
        if (editing === i)
          return (
            <ParagraphEditor
              key={i}
              initial={amendment ? amendment.text : b.segments.map((s) => s.text).join("")}
              onSave={(t) => onEditSave(i, t)}
              onCancel={onEditCancel}
            />
          );
        return (
          <div key={i} className="group relative">
            {onEditStart && (
              <button
                onClick={() => onEditStart(i)}
                aria-label="Edit this paragraph"
                className="absolute -right-8 top-0.5 hidden rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground group-hover:block"
              >
                <Pencil className="size-3.5" />
              </button>
            )}
            {amendment ? (
              <p className="mb-3 rounded-sm bg-sky-50 px-1 dark:bg-sky-950/40">
                {amendment.text}
                <span className="ml-2 select-none rounded-full bg-sky-100 px-2 py-0.5 align-middle font-sans text-[10px] font-semibold text-sky-800 dark:bg-sky-900 dark:text-sky-200">
                  edited by you
                </span>
              </p>
            ) : (
              <p className="mb-3">
                {b.segments.map((s, j) => (
                  <Seg key={j} s={s} onFlagClick={onFlagClick} />
                ))}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ParagraphEditor({
  initial,
  onSave,
  onCancel,
}: {
  initial: string;
  onSave: (text: string) => void;
  onCancel: () => void;
}) {
  const [text, setText] = useState(initial);
  return (
    <div className="mb-3">
      <Textarea value={text} onChange={(e) => setText(e.target.value)} className="min-h-28 font-serif text-[15px]" />
      <div className="mt-2 flex gap-2 font-sans">
        <Button size="sm" onClick={() => onSave(text)}>
          Save edit
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <span className="self-center text-[11px] text-muted-foreground">recorded as your edit, merged on approve</span>
      </div>
    </div>
  );
}

function Seg({ s, onFlagClick }: { s: Segment; onFlagClick?: (text: string) => void }) {
  if (s.mark === "flag")
    return (
      <span
        onClick={onFlagClick ? () => onFlagClick(s.text) : undefined}
        className={cn(
          "rounded-t-sm border-b-2 border-dotted border-amber-600 bg-amber-100 px-0.5 dark:bg-amber-950",
          onFlagClick && "cursor-pointer hover:bg-amber-200 dark:hover:bg-amber-900"
        )}
        title={onFlagClick ? "Comment on this" : undefined}
      >
        {s.text}
      </span>
    );
  if (s.mark === "add")
    return <span className="rounded-sm bg-emerald-100 px-0.5 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">{s.text}</span>;
  if (s.mark === "del")
    return <span className="rounded-sm bg-red-100 px-0.5 text-red-900 line-through dark:bg-red-950 dark:text-red-300">{s.text}</span>;
  return <>{s.text}</>;
}

function SessionRail({ session }: { session: Session }) {
  return (
    <Card className="hidden h-fit max-h-[80vh] flex-col overflow-hidden xl:flex">
      <header className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        Session {session.id} <HarnessBadge name={session.harness} />
        <span className="ml-auto normal-case tracking-normal">{session.status}</span>
      </header>
      <ScrollArea className="max-h-[70vh]">
        <div className="flex flex-col gap-3 p-3.5">
          {session.transcript.map((m, i) =>
            m.role === "system" ? (
              <div key={i} className="text-center text-[11px] text-muted-foreground">
                — {m.text} —
              </div>
            ) : (
              <div
                key={i}
                className={cn(
                  "max-w-[90%] rounded-xl px-3 py-2 text-[12.5px] leading-snug",
                  m.role === "you" ? "self-end bg-primary/10" : "self-start bg-muted"
                )}
              >
                <div className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {m.role === "you" ? "you" : session.harness}
                </div>
                {m.text}
              </div>
            )
          )}
        </div>
      </ScrollArea>
    </Card>
  );
}
