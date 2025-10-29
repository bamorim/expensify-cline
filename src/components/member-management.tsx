"use client";

import { Role } from "@prisma/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/trpc/react";
import { toast } from "sonner";
import { MoreHorizontal, UserX, Shield, ShieldCheck } from "lucide-react";
import { MemberInviteForm } from "./member-invite-form";

interface MemberManagementProps {
  organizationId: string;
  members: Array<{
    id: string;
    userId: string;
    role: Role;
    joinedAt: Date;
    user: {
      id: string;
      name: string | null;
      email: string | null;
      image: string | null;
    };
  }>;
  currentUserRole: Role;
  currentUserId: string;
  onMembersChange?: () => void;
}

export function MemberManagement({
  organizationId,
  members,
  currentUserRole,
  currentUserId,
  onMembersChange,
}: MemberManagementProps) {
  const updateRole = api.organization.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Member role updated successfully!");
      onMembersChange?.();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const removeUser = api.organization.removeUser.useMutation({
    onSuccess: () => {
      toast.success("Member removed successfully!");
      onMembersChange?.();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleRoleChange = async (userId: string, newRole: Role) => {
    if (userId === currentUserId) {
      toast.error("You cannot change your own role");
      return;
    }

    await updateRole.mutateAsync({
      organizationId,
      userId,
      role: newRole,
    });
  };

  const handleRemoveUser = async (userId: string) => {
    if (userId === currentUserId) {
      toast.error("You cannot remove yourself from the organization");
      return;
    }

    if (!confirm("Are you sure you want to remove this member?")) {
      return;
    }

    await removeUser.mutateAsync({
      organizationId,
      userId,
    });
  };

  const getRoleIcon = (role: Role) => {
    return role === Role.ADMIN ? (
      <ShieldCheck className="h-4 w-4 text-blue-600" />
    ) : (
      <Shield className="h-4 w-4 text-gray-600" />
    );
  };

  const getRoleName = (role: Role) => {
    return role === Role.ADMIN ? "Admin" : "Member";
  };

  const isAdmin = currentUserRole === Role.ADMIN;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Members</CardTitle>
            <CardDescription>
              Manage organization members and their roles
            </CardDescription>
          </div>
          {isAdmin && (
            <MemberInviteForm
              organizationId={organizationId}
              onSuccess={onMembersChange}
            >
              <Button size="sm">Invite Member</Button>
            </MemberInviteForm>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Joined</TableHead>
              {isAdmin && <TableHead className="w-[70px]">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.map((member) => (
              <TableRow key={member.id}>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={member.user.image ?? undefined} />
                      <AvatarFallback>
                        {member.user.name?.charAt(0) ?? member.user.email?.charAt(0) ?? "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="font-medium">
                        {member.user.name ?? member.user.email ?? "Unknown User"}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {member.user.email}
                      </div>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    {getRoleIcon(member.role)}
                    <span>{getRoleName(member.role)}</span>
                  </div>
                </TableCell>
                <TableCell>
                  {new Date(member.joinedAt).toLocaleDateString()}
                </TableCell>
                {isAdmin && (
                  <TableCell>
                    {member.userId !== currentUserId && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {member.role === Role.ADMIN ? (
                            <DropdownMenuItem
                              onClick={() => handleRoleChange(member.userId, Role.MEMBER)}
                            >
                              <Shield className="mr-2 h-4 w-4" />
                              Change to Member
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => handleRoleChange(member.userId, Role.ADMIN)}
                            >
                              <ShieldCheck className="mr-2 h-4 w-4" />
                              Change to Admin
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleRemoveUser(member.userId)}
                            className="text-destructive"
                          >
                            <UserX className="mr-2 h-4 w-4" />
                            Remove Member
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
