"use client";

import { useRouter } from "next/navigation";
import { OrganizationCreateForm } from "@/components/organization-create-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Building2 } from "lucide-react";
import Link from "next/link";

export default function NewOrganizationPage() {
  const router = useRouter();

  const handleSuccess = (newOrgId?: string) => {
    if (newOrgId) {
      router.push(`/org/${newOrgId}/dashboard`);
    } else {
      router.push("/app");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <Link 
            href="/app" 
            className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Organizations
          </Link>
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Create New Organization</h1>
              <p className="text-muted-foreground">
                Set up a new organization to manage expenses with your team
              </p>
            </div>
          </div>
        </div>

        <div className="max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>Organization Details</CardTitle>
              <CardDescription>
                Provide the basic information for your new organization
              </CardDescription>
            </CardHeader>
            <CardContent>
              <OrganizationCreateForm onSuccess={handleSuccess} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
