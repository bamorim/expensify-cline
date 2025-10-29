"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OrganizationSwitcher } from "@/components/organization-switcher";
import { api } from "@/trpc/react";
import { Building2, Plus } from "lucide-react";

interface Organization {
  id: string;
  name: string;
  role: "ADMIN" | "MEMBER";
  joinedAt: Date;
  _count: {
    members: number;
  };
}

export default function AppPage() {
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);

  const { data: orgs, isLoading } = api.organization.list.useQuery();

  useEffect(() => {
    if (orgs) {
      setOrganizations(orgs);
    }
  }, [orgs]);

  // Redirect to first org if user has organizations
  useEffect(() => {
    if (organizations.length > 0) {
      router.push(`/org/${organizations[0]!.id}/dashboard`);
    }
  }, [organizations, router]);

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">Your Organizations</h1>
          <p className="text-muted-foreground">
            Manage your organizations and track expenses
          </p>
        </div>

        <div className="mb-8">
          <OrganizationSwitcher />
        </div>

        {organizations.length === 0 ? (
          <div className="text-center py-16">
            <Building2 className="mx-auto h-16 w-16 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">No organizations yet</h2>
            <p className="text-muted-foreground mb-8">
              Create your first organization to start managing expenses
            </p>
            <Link href="/org/new">
              <Button size="lg">
                <Plus className="mr-2 h-4 w-4" />
                Create Organization
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {organizations.map((org) => (
              <Card key={org.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => router.push(`/org/${org.id}/dashboard`)}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      {org.name}
                    </CardTitle>
                    <span
                      className={`rounded-md px-2 py-1 text-xs font-medium ${
                        org.role === "ADMIN"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {org.role === "ADMIN" ? "Admin" : "Member"}
                    </span>
                  </div>
                  <CardDescription>
                    {org._count.members} member{org._count.members !== 1 ? "s" : ""}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-muted-foreground">
                      Joined {new Date(org.joinedAt).toLocaleDateString()}
                    </div>
                    <Button variant="outline" size="sm">
                      Open
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-12 text-center">
          <Link href="/org/new">
            <Button variant="outline">
              <Plus className="mr-2 h-4 w-4" />
              Create New Organization
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
