"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-screen place-items-center bg-background p-8">
      <div className="max-w-md text-center space-y-4">
        <div className="grid h-12 w-12 mx-auto place-items-center rounded-full bg-destructive/15 text-destructive">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold">Something broke</h1>
        <p className="text-sm text-muted-foreground">
          {error.message || "Unknown error"}
        </p>
        <Button onClick={reset} variant="brand">
          Try again
        </Button>
      </div>
    </div>
  );
}
