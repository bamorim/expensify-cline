import Link from "next/link";
import { auth } from "~/server/auth";
import { HydrateClient } from "~/trpc/server";

export default async function Home() {
  const session = await auth();

  if (!session?.user) {
    return (
      <HydrateClient>
        <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#2e026d] to-[#15162c] text-white">
          <div className="container flex flex-col items-center justify-center gap-12 px-4 py-16">
            <h1 className="text-5xl font-extrabold tracking-tight sm:text-[5rem]">
              Expense <span className="text-[hsl(280,100%,70%)]">Management</span>
            </h1>
            <div className="text-center">
              <p className="text-xl mb-8">
                Manage expenses and track spending across your organization
              </p>
              <Link
                href="/api/auth/signin"
                className="rounded-full bg-white/10 px-10 py-3 font-semibold no-underline transition hover:bg-white/20"
              >
                Sign in to get started
              </Link>
            </div>
          </div>
        </main>
      </HydrateClient>
    );
  }

  return (
      <HydrateClient>
        <main className="min-h-screen bg-background">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center py-16">
              <h1 className="text-3xl font-bold tracking-tight mb-4">Welcome to Expense Management</h1>
              <p className="text-muted-foreground mb-8">
                Continue to your organization dashboard
              </p>
              <Link
                href="/app"
                className="rounded-full bg-primary text-primary-foreground px-8 py-3 font-semibold no-underline transition hover:bg-primary/90"
              >
                Go to App
              </Link>
            </div>
          </div>
        </main>
      </HydrateClient>
    );
}
