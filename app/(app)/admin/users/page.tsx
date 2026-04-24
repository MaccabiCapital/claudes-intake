import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema";
import { UsersAdmin } from "@/components/admin/users-admin";

export const dynamic = "force-dynamic";

export default async function UsersAdminPage() {
  const session = await auth();
  if (session?.user.role !== "admin") redirect("/history");

  const rows = await db.select().from(users).orderBy(desc(users.createdAt));

  return (
    <div className="mx-auto max-w-4xl px-6 py-10 space-y-6">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
        <p className="text-sm text-muted-foreground">
          Internal tool only — no public signup.
        </p>
      </header>
      <UsersAdmin
        users={rows.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          isActive: u.isActive,
          createdAt: u.createdAt.toISOString(),
        }))}
      />
    </div>
  );
}
