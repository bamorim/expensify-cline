import { type Metadata } from "next";
import { notFound } from "next/navigation";
import { api } from "@/trpc/server";
import { CategoryManagement } from "@/components/category-management";
import { auth } from "@/server/auth";

export const metadata: Metadata = {
  title: "Expense Categories",
  description: "Manage expense categories for your organization",
};

interface CategoriesPageProps {
  params: {
    orgId: string;
  };
}

export default async function CategoriesPage({
  params,
}: CategoriesPageProps) {
  const { orgId } = params;

  // Get current user session
  const session = await auth();
  if (!session?.user?.id) {
    notFound();
  }

  // Get current user's organizations to validate access
  const organizations = await api.organization.list();
  const currentOrganization = organizations.find((org) => org.id === orgId);

  // If user doesn't have access to this organization, show 404
  if (!currentOrganization) {
    notFound();
  }

  // Get user's role in this organization
  const membership = await api.organization.getMembership({
    organizationId: orgId,
  });

  if (!membership) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Expense Categories</h1>
        <p className="text-muted-foreground">
          Create and manage expense categories for {currentOrganization.name}
        </p>
      </div>
      <CategoryManagement 
        organizationId={orgId}
        currentUserRole={membership.role}
        currentUserId={session.user.id}
      />
    </div>
  );
}
