import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { Sparkles } from "lucide-react";

export default async function LoginPage() {
  const session = await auth();
  if (session?.user) redirect("/history");

  return (
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden p-12 text-white lg:flex brand-gradient">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-lg bg-white/15 backdrop-blur">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="text-lg font-semibold tracking-tight">Claude&apos;s Intake</div>
        </div>
        <div className="space-y-4 max-w-md">
          <div className="text-3xl font-semibold leading-tight">
            From Discovery call to a branded proposal in under 10 minutes.
          </div>
          <p className="text-white/75 text-sm leading-relaxed">
            Internal proposal automation for Talkerstein Consulting Group. Fill the form,
            ship the doc.
          </p>
        </div>
        <div className="text-xs text-white/60">© Talkerstein Consulting Group</div>
      </aside>
      <main className="flex items-center justify-center p-8">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h1 className="text-2xl font-semibold">Welcome back</h1>
            <p className="text-sm text-muted-foreground">
              Sign in with your TCG email.
            </p>
          </div>
          <LoginForm />
        </div>
      </main>
    </div>
  );
}
