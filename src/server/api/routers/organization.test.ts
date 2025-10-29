import { describe, it, expect, vi, beforeEach } from "vitest";
import { organizationRouter } from "./organization";
import { db } from "~/server/db";
import { faker } from "@faker-js/faker";
import { Role } from "@prisma/client";

// Mock database to use transactional testing wrapper
vi.mock("~/server/db");

// Mock auth module
vi.mock("~/server/auth", () => ({
  auth: vi.fn(),
}));

describe("organizationRouter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("create", () => {
    it("should create a new organization and make user admin", async () => {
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

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.create({ name: "Test Organization" });

      expect(result.name).toEqual("Test Organization");
      expect(result.createdBy).toEqual(user.id);
      expect(result.members).toHaveLength(1);
      expect(result.members[0]!.userId).toEqual(user.id);
      expect(result.members[0]!.role).toEqual(Role.ADMIN);

      const organization = await db.organization.findUnique({
        where: {
          id: result.id,
        },
        include: {
          members: true,
        },
      });

      expect(organization).toBeDefined();
      expect(organization!.members).toHaveLength(1);
      expect(organization!.members[0]!.role).toEqual(Role.ADMIN);
    });
  });

  describe("getById", () => {
    it("should return organization details for members", async () => {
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

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.getById({ id: organization.id });

      expect(result.id).toEqual(organization.id);
      expect(result.name).toEqual("Test Organization");
      expect(result.members).toHaveLength(1);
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

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(caller.getById({ id: organization.id })).rejects.toThrow(
        "You are not a member of this organization",
      );
    });
  });

  describe("list", () => {
    it("should return user's organizations", async () => {
      const user = await db.user.create({
        data: {
          name: "Test User",
          email: faker.internet.email(),
        },
      });

      await db.organization.create({
        data: {
          name: "Organization 1",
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

      await db.organization.create({
        data: {
          name: "Organization 2",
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

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.list();

      expect(result).toHaveLength(2);
      expect(result.map((org) => org.name)).toContain("Organization 1");
      expect(result.map((org) => org.name)).toContain("Organization 2");
      expect(result[0]!.role).toEqual(Role.MEMBER); // Should be ordered by joinedAt desc
      expect(result[1]!.role).toEqual(Role.ADMIN);
    });
  });

  describe("getUsers", () => {
    it("should return organization members for organization members", async () => {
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
          createdBy: user.id,
          members: {
            create: [
              {
                userId: user.id,
                role: Role.ADMIN,
                invitedBy: user.id,
              },
              {
                userId: otherUser.id,
                role: Role.MEMBER,
                invitedBy: user.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.getUsers({ organizationId: organization.id });

      expect(result).toHaveLength(2);
      expect(result.map((member) => member.userId)).toContain(user.id);
      expect(result.map((member) => member.userId)).toContain(otherUser.id);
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

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.getUsers({ organizationId: organization.id }),
      ).rejects.toThrow("You are not a member of this organization");
    });
  });

  describe("inviteUser", () => {
    it("should allow admins to invite users", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const userToInvite = await db.user.create({
        data: {
          name: "User To Invite",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: {
              userId: admin.id,
              role: Role.ADMIN,
              invitedBy: admin.id,
            },
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.inviteUser({
        organizationId: organization.id,
        email: userToInvite.email!,
        role: Role.MEMBER,
      });

      expect(result.userId).toEqual(userToInvite.id);
      expect(result.role).toEqual(Role.MEMBER);
      expect(result.invitedBy).toEqual(admin.id);

      const membership = await db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: userToInvite.id,
            organizationId: organization.id,
          },
        },
      });

      expect(membership).toBeDefined();
      expect(membership!.role).toEqual(Role.MEMBER);
    });

    it("should throw FORBIDDEN if user is not an admin", async () => {
      const member = await db.user.create({
        data: {
          name: "Member User",
          email: faker.internet.email(),
        },
      });

      const userToInvite = await db.user.create({
        data: {
          name: "User To Invite",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: member.id,
          members: {
            create: {
              userId: member.id,
              role: Role.MEMBER,
              invitedBy: member.id,
            },
          },
        },
      });

      const mockSession = {
        user: member,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.inviteUser({
          organizationId: organization.id,
          email: userToInvite.email!,
        }),
      ).rejects.toThrow("Only admins can invite users to the organization");
    });

    it("should throw NOT_FOUND if user to invite doesn't exist", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: {
              userId: admin.id,
              role: Role.ADMIN,
              invitedBy: admin.id,
            },
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.inviteUser({
          organizationId: organization.id,
          email: "nonexistent@example.com",
        }),
      ).rejects.toThrow("User with this email not found");
    });

    it("should throw CONFLICT if user is already a member", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const existingMember = await db.user.create({
        data: {
          name: "Existing Member",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: [
              {
                userId: admin.id,
                role: Role.ADMIN,
                invitedBy: admin.id,
              },
              {
                userId: existingMember.id,
                role: Role.MEMBER,
                invitedBy: admin.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.inviteUser({
          organizationId: organization.id,
          email: existingMember.email!,
        }),
      ).rejects.toThrow("User is already a member of this organization");
    });
  });

  describe("updateRole", () => {
    it("should allow admins to update member roles", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const member = await db.user.create({
        data: {
          name: "Member User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: [
              {
                userId: admin.id,
                role: Role.ADMIN,
                invitedBy: admin.id,
              },
              {
                userId: member.id,
                role: Role.MEMBER,
                invitedBy: admin.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.updateRole({
        organizationId: organization.id,
        userId: member.id,
        role: Role.ADMIN,
      });

      expect(result.userId).toEqual(member.id);
      expect(result.role).toEqual(Role.ADMIN);

      const membership = await db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: member.id,
            organizationId: organization.id,
          },
        },
      });

      expect(membership).toBeDefined();
      expect(membership!.role).toEqual(Role.ADMIN);
    });

    it("should throw FORBIDDEN if user is not an admin", async () => {
      const member = await db.user.create({
        data: {
          name: "Member User",
          email: faker.internet.email(),
        },
      });

      const otherMember = await db.user.create({
        data: {
          name: "Other Member",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: member.id,
          members: {
            create: [
              {
                userId: member.id,
                role: Role.MEMBER,
                invitedBy: member.id,
              },
              {
                userId: otherMember.id,
                role: Role.MEMBER,
                invitedBy: member.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user: member,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.updateRole({
          organizationId: organization.id,
          userId: otherMember.id,
          role: Role.ADMIN,
        }),
      ).rejects.toThrow("Only admins can update member roles");
    });

    it("should throw FORBIDDEN if user tries to update their own role", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: {
              userId: admin.id,
              role: Role.ADMIN,
              invitedBy: admin.id,
            },
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.updateRole({
          organizationId: organization.id,
          userId: admin.id, // Same as current user
          role: Role.MEMBER,
        }),
      ).rejects.toThrow("You cannot update your own role");
    });
  });

  describe("removeUser", () => {
    it("should allow admins to remove users", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const member = await db.user.create({
        data: {
          name: "Member User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: [
              {
                userId: admin.id,
                role: Role.ADMIN,
                invitedBy: admin.id,
              },
              {
                userId: member.id,
                role: Role.MEMBER,
                invitedBy: admin.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      const result = await caller.removeUser({
        organizationId: organization.id,
        userId: member.id,
      });

      expect(result).toEqual({ success: true });

      const membership = await db.userOrganization.findUnique({
        where: {
          userId_organizationId: {
            userId: member.id,
            organizationId: organization.id,
          },
        },
      });

      expect(membership).toBeNull();
    });

    it("should throw FORBIDDEN if user is not an admin", async () => {
      const member = await db.user.create({
        data: {
          name: "Member User",
          email: faker.internet.email(),
        },
      });

      const otherMember = await db.user.create({
        data: {
          name: "Other Member",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: member.id,
          members: {
            create: [
              {
                userId: member.id,
                role: Role.MEMBER,
                invitedBy: member.id,
              },
              {
                userId: otherMember.id,
                role: Role.MEMBER,
                invitedBy: member.id,
              },
            ],
          },
        },
      });

      const mockSession = {
        user: member,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.removeUser({
          organizationId: organization.id,
          userId: otherMember.id,
        }),
      ).rejects.toThrow("Only admins can remove users from the organization");
    });

    it("should throw FORBIDDEN if user tries to remove themselves", async () => {
      const admin = await db.user.create({
        data: {
          name: "Admin User",
          email: faker.internet.email(),
        },
      });

      const organization = await db.organization.create({
        data: {
          name: "Test Organization",
          createdBy: admin.id,
          members: {
            create: {
              userId: admin.id,
              role: Role.ADMIN,
              invitedBy: admin.id,
            },
          },
        },
      });

      const mockSession = {
        user: admin,
        expires: "2030-12-31T23:59:59.999Z",
      };

      const caller = organizationRouter.createCaller({
        db: db,
        session: mockSession,
        headers: new Headers(),
      });

      await expect(
        caller.removeUser({
          organizationId: organization.id,
          userId: admin.id, // Same as current user
        }),
      ).rejects.toThrow("You cannot remove yourself from the organization");
    });
  });
});
