import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signOut } from "@/lib/auth";
import {
  FileText,
  History as HistoryIcon,
  Plus,
  Settings,
  Sparkles,
  LogOut,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

const NAV = [
  { href: "/new", label: "New proposal", icon: Plus },
  { href: "/history", label: "History", icon: HistoryIcon },
];

const ADMIN_NAV = [
  { href: "/admin/package-library", label: "Package library", icon: FileText },
  { href: "/admin/prompt", label: "Prompt template", icon: Sparkles },
  { href: "/admin/users", label: "Users", icon: Settings },
];

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const isAdmin = session.user.role === "admin";

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:flex flex-col gap-2 border-r bg-card/40 p-4">
        <div className="flex items-center gap-2 px-2 py-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg brand-gradient text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Claude&apos;s Intake</div>
            <div className="text-xs text-muted-foreground">TCG proposals</div>
          </div>
        </div>

        <nav className="mt-4 flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        {isAdmin ? (
          <>
            <div className="mt-4 px-3 text-xs uppercase tracking-wide text-muted-foreground/70">
              Admin
            </div>
            <nav className="flex flex-col gap-1">
              {ADMIN_NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </Link>
              ))}
            </nav>
          </>
        ) : null}

        <div className="mt-auto px-2 pt-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-3 rounded-md border bg-card p-2 text-left text-sm transition-colors hover:bg-accent">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-orange/20 text-xs font-medium text-brand-orange">
                  {(session.user.name ?? session.user.email ?? "?")
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate font-medium">
                    {session.user.name ?? session.user.email}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {session.user.role}
                  </div>
                </div>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>{session.user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/login" });
                }}
              >
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full">
                    <LogOut className="mr-2 h-4 w-4" /> Sign out
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <main className="min-w-0">{children}</main>
    </div>
  );
}
