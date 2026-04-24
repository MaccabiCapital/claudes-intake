import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-background p-8">
      <div className="max-w-md text-center space-y-4">
        <h1 className="text-3xl font-semibold">404</h1>
        <p className="text-sm text-muted-foreground">
          That page doesn&apos;t exist.
        </p>
        <Button asChild variant="brand">
          <Link href="/history">Back to history</Link>
        </Button>
      </div>
    </div>
  );
}
