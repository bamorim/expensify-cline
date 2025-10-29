import { Role } from "@prisma/client";
import { api } from "@/trpc/server";
import { MemberManagement } from "@/components/member-management";

interface MembersPageProps {
  params: {
    orgId: string;
  };
}

export default async function MembersPage({ params }: MembersPageProps) {
  const { orgId } = params;

  // Get organization details and members
  const organization = await api.organization.getById({ id: orgId });
  const members = await api.organization.getUsers({ organizationId: orgId });

  // Find current user's role in this organization
  const currentUserMembership = members.find(
    (member) => member.user.id === organization.createdBy
  );
  const currentUserRole = currentUserMembership?.role ?? Role.MEMBER;
  const currentUserId = organization.createdBy; // This should come from session, but using createdBy for now

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Members</h1>
        <p className="text-muted-foreground">
          Manage organization members and their roles
        </p>
      </div>

      <MemberManagement
        organizationId={orgId}
        members={members}
        currentUserRole={currentUserRole}
        currentUserId={currentUserId}
      />
    </div>
  );
}
