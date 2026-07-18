"use client";

import { Card } from "@/components/ui/card";

const SKILLS = [
  { name: "submit-for-review", desc: "Packages finished work as a draft and assigns it for review. Every deliverable exits through this." },
  { name: "revise-from-feedback", desc: "Picks up reviewer comments in the same warm session, revises, resubmits." },
  { name: "docx / pptx / xlsx (curated)", desc: "Office-format import & export — curated Apache/MIT skills, license-vetted." },
];

export default function SkillsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-lg font-semibold tracking-tight">Skills</h1>
      <p className="mb-4 text-sm text-muted-foreground">The bundled knowledge-work skill set. (Prototype stub.)</p>
      <div className="flex flex-col gap-2">
        {SKILLS.map((s) => (
          <Card key={s.name} className="p-3.5 text-sm">
            <div className="font-mono text-[12.5px] font-semibold">{s.name}</div>
            <p className="mt-1 text-muted-foreground">{s.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
