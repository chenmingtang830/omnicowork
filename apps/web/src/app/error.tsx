"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border p-8 text-center">
      <h1 className="text-lg font-semibold">This view could not load</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Your work is stored by the local server. Reloading this view will not discard it.
      </p>
      <p className="mt-4 rounded-md bg-muted px-3 py-2 text-left font-mono text-xs">
        {error.message}
      </p>
      <Button className="mt-5" size="sm" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
