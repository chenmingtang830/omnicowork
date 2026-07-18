"use client";

import { Card } from "@/components/ui/card";
import { HARNESSES } from "@/lib/domain";
import { HarnessBadge } from "@/components/bits";

export default function AgentsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-lg font-semibold tracking-tight">Agents</h1>
      <p className="mb-4 text-sm text-muted-foreground">
        Any harness omnigent can run — mix vendors freely. (Prototype stub.)
      </p>
      <div className="flex flex-col gap-2">
        {HARNESSES.map((h) => (
          <Card key={h} className="flex items-center gap-3 p-3.5 text-sm">
            <HarnessBadge name={h} />
            <span className="text-muted-foreground">ready · configured via omnigent</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
