"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import React from "react";

export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav className="mb-3 flex items-center gap-1 text-[12.5px] text-muted-foreground">
      {items.map((it, i) => (
        <React.Fragment key={i}>
          {i > 0 && <ChevronRight className="size-3 opacity-60" />}
          {it.href ? (
            <Link href={it.href} className="rounded px-1 py-0.5 hover:bg-muted hover:text-foreground">
              {it.label}
            </Link>
          ) : (
            <span className="px-1 font-medium text-foreground">{it.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}
