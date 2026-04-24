import { redirect } from "next/navigation";
import Link from "next/link";
import { count, sum } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { packageLibrary, proposals, prompts, users } from "@/lib/db/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Sparkles, Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  const session = await auth();
  if (session?.user.role !== "admin") redirect("/history");

  const [pkgCount] = await db.select({ count: count() }).from(packageLibrary);
  const [propCount] = await db.select({ count: count() }).from(proposals);
  const [costSum] = await db
    .select({ total: sum(proposals.llmCostUsd) })
    .from(proposals);
  const [userCount] = await db.select({ count: count() }).from(users);
  const [promptCount] = await db.select({ count: count() }).from(prompts);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-sm text-muted-foreground">
          Configure package content, prompt template, and users.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="Proposals" value={String(propCount?.count ?? 0)} />
        <Stat
          label="LLM cost (cumulative)"
          value={`$${Number(costSum?.total ?? 0).toFixed(2)}`}
        />
        <Stat label="Users" value={String(userCount?.count ?? 0)} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <AdminLink
          href="/admin/package-library"
          icon={FileText}
          title="Package library"
          description={`${pkgCount?.count ?? 0} codes — edit names, descriptions, and prices.`}
        />
        <AdminLink
          href="/admin/prompt"
          icon={Sparkles}
          title="Prompt template"
          description={`${promptCount?.count ?? 0} versions saved.`}
        />
        <AdminLink
          href="/admin/users"
          icon={Users}
          title="Users"
          description="Add or deactivate teammates."
        />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Card className="glass">
      <CardContent className="pt-6">
        <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
        <div className="mt-2 text-2xl font-semibold">{value}</div>
      </CardContent>
    </Card>
  );
}

function AdminLink({
  href,
  icon: Icon,
  title,
  description,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <Link href={href}>
      <Card className="glass transition-colors hover:border-brand-orange/40 h-full">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Icon className="h-4 w-4 text-brand-orange" />
            <CardTitle className="text-base">{title}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {description}
        </CardContent>
      </Card>
    </Link>
  );
}
