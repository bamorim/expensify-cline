import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { Role } from "@prisma/client";

/**
 * Category router for managing expense categories within organizations
 * Supports organization-scoped category management with role-based access control
 */
export const categoryRouter = createTRPCRouter({
  /**
   * Create a new expense category
   * User must be an admin of the organization
   */
  create: protectedProcedure
    .input(
      z.object({
        organizationId: z.string().cuid(),
        name: z.string()
          .min(1, "Category name is required")
          .max(100, "Category name must be less than 100 characters")
          .trim(),
        description: z.string()
          .max(500, "Description must be less than 500 characters")
          .optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { organizationId, name, description } = input;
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
          message: "Only admins can create expense categories",
        });
      }

      // Check if category name already exists in the organization
      const existingCategory = await ctx.db.expenseCategory.findUnique({
        where: {
          organizationId_name: {
            organizationId,
            name: name.trim(),
          },
        },
      });

      if (existingCategory) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A category with this name already exists in this organization",
        });
      }

      // Create the category
      const category = await ctx.db.expenseCategory.create({
        data: {
          name: name.trim(),
          description: description?.trim() || null,
          organizationId,
        },
      });

      return category;
    }),

  /**
   * Get a category by ID
   * User must be a member of the organization
   */
  getById: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .query(async ({ ctx, input }) => {
      const { id } = input;
      const userId = ctx.session.user.id;

      const category = await ctx.db.expenseCategory.findUnique({
        where: { id },
        include: {
          organization: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (!category) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      // Check if user is a member of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: category.organizationId,
          },
        },
      });

      if (!membership) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not a member of this organization",
        });
      }

      return category;
    }),

  /**
   * List all categories for an organization
   * User must be a member of the organization
   */
  list: protectedProcedure
    .input(
      z.object({
        organizationId: z.string().cuid(),
        search: z.string().optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      const { organizationId, search } = input;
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

      const where = search
        ? {
            organizationId,
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : { organizationId };

      const categories = await ctx.db.expenseCategory.findMany({
        where,
        orderBy: {
          name: "asc",
        },
      });

      return categories;
    }),

  /**
   * Update an existing category
   * User must be an admin of the organization
   */
  update: protectedProcedure
    .input(
      z.object({
        id: z.string().cuid(),
        name: z.string()
          .min(1, "Category name is required")
          .max(100, "Category name must be less than 100 characters")
          .trim()
          .optional(),
        description: z.string()
          .max(500, "Description must be less than 500 characters")
          .optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, name, description } = input;
      const userId = ctx.session.user.id;

      // Get the current category
      const currentCategory = await ctx.db.expenseCategory.findUnique({
        where: { id },
      });

      if (!currentCategory) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      // Check if user is an admin of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: currentCategory.organizationId,
          },
        },
      });

      if (!membership || membership.role !== Role.ADMIN) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can update expense categories",
        });
      }

      // Check if new name conflicts with existing category (if name is being updated)
      if (name && name.toLowerCase() !== currentCategory.name.toLowerCase()) {
        const existingCategory = await ctx.db.expenseCategory.findUnique({
          where: {
            organizationId_name: {
              organizationId: currentCategory.organizationId,
              name: name.toLowerCase(),
            },
          },
        });

        if (existingCategory) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A category with this name already exists in this organization",
          });
        }
      }

      // Update the category
      const updatedCategory = await ctx.db.expenseCategory.update({
        where: { id },
        data: {
          ...(name && { name: name.trim() }),
          ...(description !== undefined && { description: description?.trim() || null }),
        },
      });

      return updatedCategory;
    }),

  /**
   * Delete a category
   * User must be an admin of the organization
   * Note: In the future, we should check if there are expenses using this category
   */
  delete: protectedProcedure
    .input(z.object({ id: z.string().cuid() }))
    .mutation(async ({ ctx, input }) => {
      const { id } = input;
      const userId = ctx.session.user.id;

      // Get the category
      const category = await ctx.db.expenseCategory.findUnique({
        where: { id },
      });

      if (!category) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Category not found",
        });
      }

      // Check if user is an admin of the organization
      const membership = await ctx.db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId,
            organizationId: category.organizationId,
          },
        },
      });

      if (!membership || membership.role !== Role.ADMIN) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "Only admins can delete expense categories",
        });
      }

      // TODO: Add safety check for existing expenses when expense model is implemented
      // For now, we'll allow deletion but this should be enhanced in the future

      // Delete the category
      await ctx.db.expenseCategory.delete({
        where: { id },
      });

      return { success: true };
    }),
});
