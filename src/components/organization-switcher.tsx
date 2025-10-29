"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/trpc/react";
import { Building2, ChevronDown, Plus } from "lucide-react";

interface Organization {
  id: string;
  name: string;
  role: "ADMIN" | "MEMBER";
  joinedAt: Date;
  _count: {
    members: number;
  };
}

interface OrganizationSwitcherProps {
  currentOrganization?: Organization | null;
}

export function OrganizationSwitcher({ currentOrganization }: OrganizationSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const { data: organizations, isLoading } = api.organization.list.useQuery();

  const handleOrganizationSelect = (organizationId: string) => {
    // Extract the current path after /org/[orgId] and navigate to new org
    const pathSegments = pathname.split("/");
    const orgIndex = pathSegments.indexOf("org");
    
    if (orgIndex !== -1 && pathSegments.length > orgIndex + 2) {
      // Keep the current path within the organization
      const remainingPath = pathSegments.slice(orgIndex + 2).join("/");
      router.push(`/org/${organizationId}/${remainingPath}`);
    } else {
      // Go to dashboard
      router.push(`/org/${organizationId}/dashboard`);
    }
    setIsOpen(false);
  };

  const getRoleBadge = (role: "ADMIN" | "MEMBER") => {
    return role === "ADMIN" ? (
      <span className="ml-2 rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-800">
        Admin
      </span>
    ) : (
      <span className="ml-2 rounded-md bg-gray-100 px-2 py-1 text-xs font-medium text-gray-800">
        Member
      </span>
    );
  };

  if (isLoading) {
    return (
      <Button variant="outline" disabled>
        <Building2 className="mr-2 h-4 w-4" />
        Loading organizations...
      </Button>
    );
  }

  if (!organizations || organizations.length === 0) {
    return (
      <Button asChild>
        <a href="/org/new">
          <Plus className="mr-2 h-4 w-4" />
          Create Organization
        </a>
      </Button>
    );
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="w-[280px] justify-start">
          {currentOrganization ? (
            <>
              <Avatar className="mr-2 h-5 w-5">
                <AvatarFallback>
                  {currentOrganization.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col items-start">
                <span className="text-sm font-medium">
                  {currentOrganization.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {currentOrganization._count.members} members
                </span>
              </div>
              {getRoleBadge(currentOrganization.role)}
            </>
          ) : (
            <>
              <Building2 className="mr-2 h-4 w-4" />
              <span>Select Organization</span>
            </>
          )}
          <ChevronDown className="ml-auto h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[280px] bg-white border-gray-200 shadow-lg">
        <DropdownMenuLabel>Organizations</DropdownMenuLabel>
        {organizations.map((org) => (
          <DropdownMenuItem
            key={org.id}
            onClick={() => handleOrganizationSelect(org.id)}
            className="cursor-pointer"
          >
            <div className="flex flex-col items-start flex-1">
              <div className="flex items-center">
                <Avatar className="mr-2 h-5 w-5">
                  <AvatarFallback>
                    {org.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{org.name}</span>
              </div>
              <div className="flex items-center text-xs text-muted-foreground">
                <span>{org._count.members} members</span>
                {getRoleBadge(org.role)}
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem asChild>
          <a href="/org/new" className="cursor-pointer flex items-center">
            <Plus className="mr-2 h-4 w-4" />
            Create New Organization
          </a>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
