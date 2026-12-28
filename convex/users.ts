import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";

const LIST_LIMIT = 50;

const adminUser = v.object({
  _id: v.id("users"),
  name: v.string(),
  role: v.union(v.literal("user"), v.literal("admin")),
  trustedLender: v.boolean(),
});

export const current = query({
  args: {},
  returns: v.union(
    v.null(),
    v.object({
      _id: v.id("users"),
      name: v.string(),
      role: v.union(v.literal("user"), v.literal("admin")),
    }),
  ),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (!user) {
      return null;
    }

    return {
      _id: user._id,
      name: user.name,
      role: user.role,
    };
  },
});

export const store = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new Error("Unauthenticated");
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    const name = identity.name ?? "Anonymous";
    const email = identity.email;

    if (existing !== null) {
      const patch: { name?: string; email?: string } = {};
      if (existing.name !== name) {
        patch.name = name;
      }
      if (email && existing.email !== email) {
        patch.email = email;
      }
      if (patch.name !== undefined || patch.email !== undefined) {
        await ctx.db.patch("users", existing._id, patch);
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      name,
      tokenIdentifier: identity.tokenIdentifier,
      ...(email ? { email } : {}),
      role: "user",
      trustedLender: false,
    });
  },
});

export const listForAdmin = query({
  args: {},
  returns: v.array(adminUser),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").take(LIST_LIMIT);
    return users.map((user) => ({
      _id: user._id,
      name: user.name,
      role: user.role,
      trustedLender: user.trustedLender,
    }));
  },
});

export const setTrustedLender = mutation({
  args: {
    userId: v.id("users"),
    trustedLender: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch("users", user._id, {
      trustedLender: args.trustedLender,
    });
    return null;
  },
});

export const promoteAdmin = internalMutation({
  args: { userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch("users", user._id, { role: "admin" });
    return null;
  },
});

export const setRole = internalMutation({
  args: {
    userId: v.id("users"),
    role: v.union(v.literal("user"), v.literal("admin")),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError("User not found");
    }

    await ctx.db.patch("users", user._id, { role: args.role });
    return null;
  },
});

export const setContact = internalMutation({
  args: {
    userId: v.id("users"),
    email: v.string(),
    name: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError("User not found");
    }

    const email = args.email.trim().toLowerCase();
    if (!email.includes("@") || email.length > 320) {
      throw new ConvexError("Email is invalid");
    }

    await ctx.db.patch("users", user._id, {
      email,
      ...(args.name ? { name: args.name } : {}),
    });
    return null;
  },
});
