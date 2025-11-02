import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { Role } from "@prisma/client";

/**
 * Organization router for managing organizations and their members
 * Supports URL-based organization context with role-based access control
 */
export const organizationRouter = createTRPCRouter({
  /**
   * Create a new organization
   * User automatically becomes admin of the created organization
   */
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1, "Organization name is required").max(100),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { name } = input;
      const userId = ctx.session.user.id;

      // Create organization and add user as admin in a transaction
      const organization = await ctx.db.organization.create({
        data: {
          name,
          createdBy: userId,
          members: {
            create: {
              userId,
              role: Role.ADMIN,
              invitedBy: userId,
            },
          },
        },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  image: true,
                },
              },
            },
          },
        },
      });

      return organization;
    }),

  /**
   * Get organization details by ID
   * User must be a member of the organization
   */
  getById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const { id } = input;
      const userId = ctx.session.user.id;

      // Check if user is a member of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: id,
          },
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this organization",
        });
      }

      const organization = await ctx.db.organization.findUnique({
        where: { id },
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  image: true,
                },
              },
            },
            orderBy: {
              joinedAt: "asc",
            },
          },
          creator: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      });

      if (!organization) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Organization not found",
        });
      }

      return organization;
    }),

  /**
   * Get current user's membership in an organization
   * User must be a member of the organization
   */
  getMembership: protectedProcedure
    .input(z.object({ organizationId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const { organizationId } = input;
      const userId = ctx.session.user.id;

      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this organization",
        });
      }

      return membership;
    }),

  /**
   * List organizations for the current user
   */
  list: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id;

    const organizations = await ctx.db.userOrganization.findMany({
      where: { userId },
      include: {
        organization: {
          include: {
            creator: {
              select: {
                id: true,
                name: true,
                email: true,
                image: true,
              },
            },
            _count: {
              select: {
                members: true,
              },
            },
          },
        },
      },
      orderBy: {
        joinedAt: "desc",
      },
    });

    return organizations.map((membership) => ({
      ...membership.organization,
      role: membership.role,
      joinedAt: membership.joinedAt,
    }));
  }),

  /**
   * Get members of an organization
   * User must be a member of the organization
   */
  getUsers: protectedProcedure
    .input(z.object({ organizationId: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const { organizationId } = input;
      const userId = ctx.session.user.id;

      // Check if user is a member of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this organization",
        });
      }

      const members = await ctx.db.userOrganization.findMany({
        where: { organizationId },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
        orderBy: {
          joinedAt: "asc",
        },
      });

      return members;
    }),

  /**
   * Invite a user to an organization
   * User must be an admin of the organization
   */
  inviteUser: protectedProcedure
    .input(
      z.object({
        organizationId: z.string().cuid(),
        email: z.string().email("Invalid email address"),
        role: z.nativeEnum(Role).default(Role.MEMBER),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { organizationId, email, role } = input;
      const userId = ctx.session.user.id;

      // Check if user is an admin of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!membership || membership.role !== Role.ADMIN) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can invite users to the organization",
        });
      }

      // Find the user to invite
      const userToInvite = await ctx.db.user.findUnique({
        where: { email },
      });

      if (!userToInvite) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User with this email not found",
        });
      }

      // Check if user is already a member
      const existingMembership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: userToInvite.id,
            organizationId,
          },
        },
      });

      if (existingMembership) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "User is already a member of this organization",
        });
      }

      // Add user to organization
      const newMembership = await ctx.db.userOrganization.create({
        data: {
          userId: userToInvite.id,
          organizationId,
          role,
          invitedBy: userId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      });

      return newMembership;
    }),

  /**
   * Update a member's role
   * User must be an admin of the organization
   */
  updateRole: protectedProcedure
    .input(
      z.object({
        organizationId: z.string().cuid(),
        userId: z.string().cuid(),
        role: z.nativeEnum(Role),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { organizationId, userId, role } = input;
      const currentUserId = ctx.session.user.id;

      // Check if current user is an admin of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: currentUserId,
            organizationId,
          },
        },
      });

      if (!membership || membership.role !== Role.ADMIN) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can update member roles",
        });
      }

      // Prevent users from updating their own role
      if (userId === currentUserId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You cannot update your own role",
        });
      }

      // Check if target user is a member
      const targetMembership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!targetMembership) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User is not a member of this organization",
        });
      }

      // Update the role
      const updatedMembership = await ctx.db.userOrganization.update({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
        data: { role },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              image: true,
            },
          },
        },
      });

      return updatedMembership;
    }),

  /**
   * Remove a user from an organization
   * User must be an admin of the organization
   */
  removeUser: protectedProcedure
    .input(
      z.object({
        organizationId: z.string().cuid(),
        userId: z.string().cuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { organizationId, userId } = input;
      const currentUserId = ctx.session.user.id;

      // Check if current user is an admin of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: currentUserId,
            organizationId,
          },
        },
      });

      if (!membership || membership.role !== Role.ADMIN) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can remove users from the organization",
        });
      }

      // Prevent users from removing themselves
      if (userId === currentUserId) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You cannot remove yourself from the organization",
        });
      }

      // Check if target user is a member
      const targetMembership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      if (!targetMembership) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "User is not a member of this organization",
        });
      }

      // Remove the user
      await ctx.db.userOrganization.delete({
        where: {
          userId_organizationId: {
            userId,
            organizationId,
          },
        },
      });

      return { success: true };
    }),
});
