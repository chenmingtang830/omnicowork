"use client";

import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Crumbs } from "@/components/crumbs";
import { useStore } from "@/lib/store";
import { LayoutGrid } from "lucide-react";

export default function ProjectsOverview() {
  const { projects, tasks } = useStore();
  return (
    <div className="mx-auto max-w-3xl">
      <Crumbs items={[{ label: "Projects" }]} />
      <h1 className="mb-4 text-lg font-semibold tracking-tight">Projects</h1>
      <div className="grid gap-3 sm:grid-cols-2">
        {projects.map((p) => {
          const mine = tasks.filter((t) => t.projectId === p.id);
          const working = mine.filter((t) => t.state === "in_progress").length;
          const waiting = mine.filter((t) => t.state === "needs_review").length;
          return (
            <Link key={p.id} href={`/projects/${p.id}`}>
              <Card className="p-4 transition-colors hover:border-primary/40">
                <div className="flex items-center gap-2 font-medium">
                  <LayoutGrid className="size-4 text-muted-foreground" /> {p.name}
                </div>
                <p className="mt-2 text-[12.5px] text-muted-foreground">
                  {working} in progress
                  {waiting > 0 && (
                    <>
                      {" · "}
                      <span className="font-medium text-blue-700 dark:text-blue-300">{waiting} waiting on you</span>
                    </>
                  )}
                  {" · "}
                  {mine.length} total
                </p>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
