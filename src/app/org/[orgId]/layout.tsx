import { type ReactNode } from "react";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { OrganizationSwitcher } from "@/components/organization-switcher";
import { api } from "@/trpc/server";

interface OrganizationLayoutProps {
  children: ReactNode;
  params: {
    orgId: string;
  };
}

export default async function OrganizationLayout({
  children,
  params,
}: OrganizationLayoutProps) {
  const { orgId } = params;
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") ?? "";

  // Get current user's organizations to validate access
  const organizations = await api.organization.list();
  const currentOrganization = organizations.find((org) => org.id === orgId);

  // If user doesn't have access to this organization, show 404
  if (!currentOrganization) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <div className="flex items-center gap-4">
            <OrganizationSwitcher currentOrganization={currentOrganization} />
          </div>
          <nav className="flex items-center gap-6">
            <a
              href={`/org/${orgId}/dashboard`}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                pathname === `/org/${orgId}/dashboard`
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Dashboard
            </a>
            <a
              href={`/org/${orgId}/members`}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                pathname === `/org/${orgId}/members`
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Members
            </a>
            <a
              href={`/org/${orgId}/expenses`}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                pathname.startsWith(`/org/${orgId}/expenses`)
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Expenses
            </a>
            <a
              href={`/org/${orgId}/categories`}
              className={`text-sm font-medium transition-colors hover:text-primary ${
                pathname.startsWith(`/org/${orgId}/categories`)
                  ? "text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              Categories
            </a>
          </nav>
        </div>
      </header>
      <main className="container mx-auto px-4 py-8">{children}</main>
    </div>
  );
}
