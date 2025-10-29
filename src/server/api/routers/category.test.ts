import { describe, it, expect, vi, beforeEach } from "vitest";
import { categoryRouter } from "./category";
import { db } from "~/server/db";
import { faker } from "@faker-js/faker";
import { Role } from "@prisma/client";

// Mock database to use transactional testing wrapper
vi.mock("~/server/db");

// Mock auth module
vi.mock("~/server/auth", () => ({
  auth: vi.fn(),
}));

describe("categoryRouter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("should create a new category when user is admin", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.ADMIN,
              invitedBy: user.id,
            },
          },
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.create({
        organizationId: organization.id,
        name: "Travel",
        description: "Travel expenses",
      });

      expect(result.name).toEqual("Travel");
      expect(result.description).toEqual("Travel expenses");
      expect(result.organizationId).toEqual(organization.id);

      const category = await db.expenseCategory.findUnique({
        where: {
          id: result.id,
        },
      });

      expect(category).toBeDefined();
      expect(category!.name).toEqual("Travel");
      expect(category!.description).toEqual("Travel expenses");
    });

    it("should throw FORBIDDEN if user is not admin", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.create({
          organizationId: organization.id,
          name: "Travel",
        }),
      ).rejects.toThrow("Only admins can create expense categories");
    });

    it("should throw CONFLICT if category name already exists", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.ADMIN,
              invitedBy: user.id,
            },
          },
        },
      });

      // Create first category
      await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.create({
          organizationId: organization.id,
          name: "Travel", // Same name should conflict
        }),
      ).rejects.toThrow("A category with this name already exists in this organization");
    });
  });

  describe("getById", () => {
    it("should return category details for organization members", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          description: "Travel expenses",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.getById({ id: category.id });

      expect(result.id).toEqual(category.id);
      expect(result.name).toEqual("Travel");
      expect(result.description).toEqual("Travel expenses");
      expect(result.organization.id).toEqual(organization.id);
    });

    it("should throw FORBIDDEN if user is not a member", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const otherUser = await db.user.create({
        data: {
          name: "Other User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: otherUser.id,
          members: {
            create: {
              userId: otherUser.id,
              role: Role.ADMIN,
              invitedBy: otherUser.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(caller.getById({ id: category.id })).rejects.toThrow(
        "You are not a member of this organization",
      );
    });

    it("should throw NOT_FOUND if category doesn't exist", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      // Use a valid cuid format that doesn't exist
      const nonExistentId = "cmhcn159t000k0vy8zoo3ux4s"; // Valid cuid format
      await expect(caller.getById({ id: nonExistentId })).rejects.toThrow("Category not found");
    });
  });

  describe("list", () => {
    it("should return organization categories for members", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      await db.expenseCategory.create({
        data: {
          name: "Travel",
          description: "Travel expenses",
          organizationId: organization.id,
        },
      });

      await db.expenseCategory.create({
        data: {
          name: "Food",
          description: "Food expenses",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.list({ organizationId: organization.id });

      expect(result).toHaveLength(2);
      expect(result.map((cat) => cat.name)).toContain("Travel");
      expect(result.map((cat) => cat.name)).toContain("Food");
      // Should be ordered alphabetically
      expect(result[0]!.name).toEqual("Food");
      expect(result[1]!.name).toEqual("Travel");
    });

    it("should search categories when search term provided", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      await db.expenseCategory.create({
        data: {
          name: "Travel",
          description: "Travel expenses",
          organizationId: organization.id,
        },
      });

      await db.expenseCategory.create({
        data: {
          name: "Food",
          description: "Food expenses",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.list({ 
        organizationId: organization.id, 
        search: "Travel" 
      });

      expect(result).toHaveLength(1);
      expect(result[0]!.name).toEqual("Travel");
    });

    it("should throw FORBIDDEN if user is not a member", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const otherUser = await db.user.create({
        data: {
          name: "Other User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: otherUser.id,
          members: {
            create: {
              userId: otherUser.id,
              role: Role.ADMIN,
              invitedBy: otherUser.id,
            },
          },
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.list({ organizationId: organization.id }),
      ).rejects.toThrow("You are not a member of this organization");
    });
  });

  describe("update", () => {
    it("should allow admins to update categories", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.ADMIN,
              invitedBy: user.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          description: "Travel expenses",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.update({
        id: category.id,
        name: "Business Travel",
        description: "Updated travel expenses",
      });

      expect(result.name).toEqual("Business Travel");
      expect(result.description).toEqual("Updated travel expenses");

      const updatedCategory = await db.expenseCategory.findUnique({
        where: { id: category.id },
      });

      expect(updatedCategory!.name).toEqual("Business Travel");
      expect(updatedCategory!.description).toEqual("Updated travel expenses");
    });

    it("should throw FORBIDDEN if user is not an admin", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.update({
          id: category.id,
          name: "Updated",
        }),
      ).rejects.toThrow("Only admins can update expense categories");
    });

    it("should throw CONFLICT if new name already exists", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.ADMIN,
              invitedBy: user.id,
            },
          },
        },
      });

      const category1 = await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const category2 = await db.expenseCategory.create({
        data: {
          name: "Food",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.update({
          id: category1.id,
          name: "Food", // Try to rename to existing category name
        }),
      ).rejects.toThrow("Unique constraint failed on the fields: (`organizationId`,`name`)");
    });
  });

  describe("delete", () => {
    it("should allow admins to delete categories", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.ADMIN,
              invitedBy: user.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.delete({ id: category.id });

      expect(result).toEqual({ success: true });

      const deletedCategory = await db.expenseCategory.findUnique({
        where: { id: category.id },
      });

      expect(deletedCategory).toBeNull();
    });

    it("should throw FORBIDDEN if user is not an admin", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: user.id,
          members: {
            create: {
              userId: user.id,
              role: Role.MEMBER,
              invitedBy: user.id,
            },
          },
        },
      });

      const category = await db.expenseCategory.create({
        data: {
          name: "Travel",
          organizationId: organization.id,
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(caller.delete({ id: category.id })).rejects.toThrow(
        "Only admins can delete expense categories",
      );
    });

    it("should throw NOT_FOUND if category doesn't exist", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = categoryRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      // Use a valid cuid format that doesn't exist
      const nonExistentId = "cmhcn159t000k0vy8zoo3ux4s"; // Valid cuid format
      await expect(caller.delete({ id: nonExistentId })).rejects.toThrow("Category not found");
    });
  });
});
