/**
 * DemoEngine — canned agents on timers. Powers `--demo` mode (the
 * zero-install product tour and hosted demo) and the e2e test.
 * Flows mirror the launch GIF script: single-session brief with teammate
 * + reviewer, and one-sentence fan-out to parallel child sessions.
 */
import type { Session, Task } from "@omnicowork/core";
import type { DispatchResult, Engine } from "./engine.js";
import { resolveRoute } from "./engine.js";
import { Store } from "./store.js";
import {
  BRIEF_MD_V1,
  BRIEF_MD_V2,
  BRIEF_TITLE,
  REVIEWER_CRITIQUE,
  SOURCES_CSV,
} from "./seeds.js";

const now = () => Date.now();

export class DemoEngine implements Engine {
  readonly name = "demo" as const;
  private revised = new Set<number>();

  constructor(private store: Store) {}

  private newTask(session: Session, parentTaskId?: string): Task {
    return {
      id: `t-${session.id}`,
      sessionId: session.id,
      parentTaskId,
      projectId: session.projectId,
      title: session.title,
      harness: session.harness,
      state: "in_progress",
      assignee: "richard",
      priority: "none",
      labels: [],
      startedAgo: "now",
    };
  }

  async dispatch(opts: {
    prompt: string;
    projectId: string;
    agent: string;
    hostId?: string;
    workspace?: string;
  }): Promise<DispatchResult> {
    if (opts.agent === "orchestrator") return this.fanOut(opts);
    const routed =
      opts.agent === "auto"
        ? resolveRoute(this.store.rules, opts.prompt)
        : { harness: opts.agent as Session["harness"], note: "" };
    const id = this.store.allocSessionId();
    const isBrief = /brief|linear|notion/i.test(opts.prompt);
    const title = isBrief ? BRIEF_TITLE : opts.prompt.replace(/\.$/, "").slice(0, 80);
    const session: Session = {
      id,
      title,
      projectId: opts.projectId,
      harness: routed.harness,
      status: "working",
      participants: ["richard"],
      files: [],
      transcript: [
        { role: "you", who: "richard", text: opts.prompt, at: now() },
        {
          role: "system",
          who: "system",
          text: `${routed.note ? routed.note + " · " : ""}session ${id} started · ${routed.harness}`,
          at: now(),
        },
      ],
    };
    this.store.upsertSession(session);
    this.store.upsertTask(this.newTask(session));

    setTimeout(() => {
      this.store.addMsg(id, {
        role: "worker",
        who: routed.harness,
        text: "On it — outlining first, then drafting into artifacts/.",
        at: now(),
      });
    }, 900);
    setTimeout(() => {
      this.store.setFiles(
        id,
        [
          { path: "brief.md", content: BRIEF_MD_V1 },
          { path: "sources.csv", content: SOURCES_CSV },
        ],
        "waiting"
      );
      this.store.addMsg(id, {
        role: "worker",
        who: routed.harness,
        text: "First draft is in brief.md, with a sources table alongside. Heads up: the 62% adoption figure comes from a secondary source I couldn't trace — verify or tell me to cut it.",
        at: now(),
      });
    }, 3200);
    setTimeout(() => {
      const s = this.store.session(id);
      if (!s || s.status === "archived") return;
      if (!s.participants.includes("sarah")) {
        s.participants = [...s.participants, "sarah"];
        this.store.upsertSession({ ...s });
      }
      this.store.addMsg(id, {
        role: "teammate",
        who: "sarah",
        text: "Dropping in from the share link — intro reads well. I'd cut any number we can't source, we got burned last quarter.",
        at: now(),
      });
    }, 6200);
    return { sessionId: id };
  }

  /** One sentence → orchestrator parent + parallel children (polly pattern). */
  private async fanOut(opts: { prompt: string; projectId: string }): Promise<DispatchResult> {
    const parentId = this.store.allocSessionId();
    const parent: Session = {
      id: parentId,
      title: `Fan-out: ${opts.prompt.replace(/\.$/, "").slice(0, 70)}`,
      projectId: opts.projectId,
      harness: "claude-code",
      status: "working",
      participants: ["richard"],
      files: [],
      transcript: [
        { role: "you", who: "richard", text: opts.prompt, at: now() },
        {
          role: "system",
          who: "system",
          text: `orchestrator session ${parentId} started · splitting the work`,
          at: now(),
        },
      ],
    };
    this.store.upsertSession(parent);
    const parentTask = this.newTask(parent);
    this.store.upsertTask(parentTask);

    const children: { title: string; harness: Session["harness"]; file: string; content: string }[] = [
      {
        title: "Research: Linear agents",
        harness: "claude-code",
        file: "linear-notes.md",
        content:
          "# Linear agents — notes\n\nAgents are workspace members; human stays primary assignee. 10+ integrations listed; no adoption figures published.\n",
      },
      {
        title: "Research: Notion external agents",
        harness: "codex",
        file: "notion-notes.md",
        content:
          "# Notion external agents — notes\n\n@-mention agents in pages; direct database task hand-off; API for custom agents. No runtime cost surface.\n",
      },
    ];

    let done = 0;
    children.forEach((c, idx) => {
      setTimeout(() => {
        const cid = this.store.allocSessionId();
        const child: Session = {
          id: cid,
          title: c.title,
          projectId: opts.projectId,
          harness: c.harness,
          status: "working",
          parentSessionId: parentId,
          participants: ["richard"],
          files: [],
          transcript: [
            {
              role: "system",
              who: "system",
              text: `spawned by session ${parentId} · scoped task: ${c.title}`,
              at: now(),
            },
          ],
        };
        this.store.upsertSession(child);
        this.store.upsertTask({ ...this.newTask(child, parentTask.id) });
        this.store.addMsg(parentId, {
          role: "system",
          who: "system",
          text: `spawned session ${cid} (${c.harness}) → ${c.title}`,
          at: now(),
        });

        setTimeout(() => {
          this.store.setFiles(cid, [{ path: c.file, content: c.content }], "waiting");
          this.store.addMsg(cid, {
            role: "worker",
            who: c.harness,
            text: `Notes are in ${c.file}. Reporting back to the orchestrator.`,
            at: now(),
          });
          this.store.addMsg(parentId, {
            role: "system",
            who: "system",
            text: `session ${cid} finished → ${c.file}`,
            at: now(),
          });
          done += 1;
          if (done === children.length) {
            setTimeout(() => {
              this.store.setFiles(
                parentId,
                [
                  { path: "brief.md", content: BRIEF_MD_V2 },
                  { path: "sources.csv", content: SOURCES_CSV },
                ],
                "waiting"
              );
              this.store.addMsg(parentId, {
                role: "worker",
                who: "claude-code",
                text: "Synthesized both research threads into brief.md (the unverifiable 62% figure is excluded — Linear publishes no adoption data). Ready for your read.",
                at: now(),
              });
            }, 1800);
          }
        }, 2600 + idx * 900);
      }, 700 + idx * 500);
    });
    return { sessionId: parentId };
  }

  async send(sessionId: number, text: string, who: string, role: "you" | "teammate"): Promise<void> {
    const s = this.store.session(sessionId);
    if (!s || s.status === "archived") return;
    if (role === "teammate" && !s.participants.includes(who)) {
      s.participants = [...s.participants, who];
      this.store.upsertSession({ ...s });
    }
    this.store.addMsg(sessionId, { role, who, text, at: now() }, "working");
    const harness = s.harness;
    const first = !this.revised.has(sessionId);
    this.revised.add(sessionId);
    setTimeout(() => {
      const cur = this.store.session(sessionId);
      if (!cur || cur.status === "archived") return;
      if (first && cur.files.some((f) => f.path === "brief.md")) {
        this.store.setFiles(
          sessionId,
          cur.files.map((f) => (f.path === "brief.md" ? { ...f, content: BRIEF_MD_V2 } : f)),
          "waiting"
        );
        this.store.addMsg(sessionId, {
          role: "worker",
          who: harness,
          text: "Done — removed the unverified figure and stated explicitly that Linear has published no adoption data. brief.md updated; nothing else touched.",
          at: now(),
        });
      } else {
        this.store.addMsg(
          sessionId,
          { role: "worker", who: harness, text: "Updated the files accordingly — keep the notes coming.", at: now() },
          "waiting"
        );
      }
    }, 2100);
  }

  async askReviewer(sessionId: number): Promise<void> {
    const reviewer = this.store.agents.find((a) => a.role === "reviewer");
    const rname = `reviewer · ${reviewer?.harness ?? "pi"}`;
    this.store.addMsg(
      sessionId,
      { role: "system", who: "system", text: `${rname} joined the session`, at: now() },
      "working"
    );
    setTimeout(() => {
      this.store.addMsg(sessionId, { role: "reviewer", who: rname, text: REVIEWER_CRITIQUE, at: now() });
    }, 1500);
    setTimeout(() => {
      const cur = this.store.session(sessionId);
      if (!cur || cur.status === "archived") return;
      this.revised.add(sessionId);
      this.store.setFiles(
        sessionId,
        cur.files.map((f) => (f.path === "brief.md" ? { ...f, content: BRIEF_MD_V2 } : f)),
        "waiting"
      );
      this.store.addMsg(sessionId, {
        role: "worker",
        who: cur.harness,
        text: "Addressed both points: cut the 62% figure (said the data doesn't exist) and the runtime-cost gap is stated in the closing line. brief.md updated.",
        at: now(),
      });
    }, 3900);
  }

  async stop(sessionId: number): Promise<void> {
    this.store.addMsg(
      sessionId,
      { role: "system", who: "system", text: "richard stopped the agent", at: now() },
      "waiting"
    );
  }

  async continueFrom(artifactId: string): Promise<number> {
    const artifact = this.store.artifacts.find((a) => a.id === artifactId);
    if (!artifact) throw new Error(`artifact ${artifactId} not found`);
    const latest = artifact.versions[artifact.versions.length - 1];
    const id = this.store.allocSessionId();
    const fileName = artifact.kind === "dataset" ? `${artifact.id}.csv` : `${artifact.id}.md`;
    const session: Session = {
      id,
      title: artifact.title,
      projectId: artifact.projectId,
      harness: "claude-code",
      status: "waiting",
      participants: ["richard"],
      artifactLinks: { [fileName]: artifact.id },
      files: [{ path: fileName, content: latest.content }],
      transcript: [
        {
          role: "system",
          who: "system",
          text: `imported ${artifact.title} · v${latest.n} and history from session ${latest.sessionId}`,
          at: now(),
        },
        { role: "worker", who: "claude-code", text: `Picking up from v${latest.n} — what should change?`, at: now() },
      ],
    };
    this.store.upsertSession(session);
    this.store.upsertTask({ ...this.newTask(session), state: "waiting" });
    return id;
  }
}
