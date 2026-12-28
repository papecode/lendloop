import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { assertToday, rangesOverlap } from "./lib/dates";
import { assertLength } from "./lib/validate";
import { toolCategory } from "./schema";

const LIST_LIMIT = 50;

const publicTool = v.object({
  _id: v.id("tools"),
  name: v.string(),
  category: toolCategory,
});

const catalogTool = v.object({
  _id: v.id("tools"),
  name: v.string(),
  category: toolCategory,
  condition: v.string(),
  description: v.string(),
  availableNow: v.boolean(),
  isOwn: v.boolean(),
});

const ownedTool = v.object({
  _id: v.id("tools"),
  name: v.string(),
  category: toolCategory,
  condition: v.string(),
  description: v.string(),
  available: v.boolean(),
});

const adminTool = v.object({
  _id: v.id("tools"),
  name: v.string(),
  category: toolCategory,
  available: v.boolean(),
  ownerName: v.string(),
});

async function approvedLoansForTool(ctx: QueryCtx, toolId: Id<"tools">) {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) =>
      q.eq("toolId", toolId).eq("status", "approved"),
    )
    .take(LIST_LIMIT);
}

function isOnLoanToday(loans: Doc<"loans">[], today: string) {
  return loans.some((loan) =>
    rangesOverlap(loan.startDate, loan.endDate, today, today),
  );
}

export const listAvailable = query({
  args: { today: v.string() },
  returns: v.array(publicTool),
  handler: async (ctx, args) => {
    assertToday(args.today);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_available", (q) => q.eq("available", true))
      .take(LIST_LIMIT);

    const visible = [];
    for (const tool of tools) {
      const loans = await approvedLoansForTool(ctx, tool._id);
      if (!isOnLoanToday(loans, args.today)) {
        visible.push({
          _id: tool._id,
          name: tool.name,
          category: tool.category,
        });
      }
    }

    return visible;
  },
});

export const listCatalog = query({
  args: {
    today: v.string(),
    category: v.optional(toolCategory),
  },
  returns: v.array(catalogTool),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    assertToday(args.today);

    const category = args.category;
    const tools = category
      ? await ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", category))
          .take(LIST_LIMIT)
      : await ctx.db
          .query("tools")
          .withIndex("by_available", (q) => q.eq("available", true))
          .take(LIST_LIMIT);

    const listed = tools.filter((tool) => tool.available);
    const catalog = [];

    for (const tool of listed) {
      const loans = await approvedLoansForTool(ctx, tool._id);
      catalog.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        availableNow: !isOnLoanToday(loans, args.today),
        isOwn: tool.ownerId === user._id,
      });
    }

    return catalog;
  },
});

export const listAll = query({
  args: {},
  returns: v.array(adminTool),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const tools = await ctx.db.query("tools").take(LIST_LIMIT);
    const listed = [];

    for (const tool of tools) {
      const owner = await ctx.db.get("users", tool.ownerId);
      listed.push({
        _id: tool._id,
        name: tool.name,
        category: tool.category,
        available: tool.available,
        ownerName: owner?.name ?? "Neighbor",
      });
    }

    return listed;
  },
});

export const listMine = query({
  args: {},
  returns: v.array(ownedTool),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(LIST_LIMIT);

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      available: tool.available,
    }));
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    category: toolCategory,
    condition: v.string(),
    description: v.string(),
  },
  returns: v.id("tools"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    return await ctx.db.insert("tools", {
      ownerId: user._id,
      name: assertLength(args.name, "Name", 1, 80),
      category: args.category,
      condition: assertLength(args.condition, "Condition", 1, 40),
      description: assertLength(args.description, "Description", 1, 500),
      available: true,
    });
  },
});

export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: toolCategory,
    condition: v.string(),
    description: v.string(),
    available: v.boolean(),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool || tool.ownerId !== user._id) {
      throw new ConvexError("You can only edit your own listings");
    }

    await ctx.db.patch("tools", args.toolId, {
      name: assertLength(args.name, "Name", 1, 80),
      category: args.category,
      condition: assertLength(args.condition, "Condition", 1, 40),
      description: assertLength(args.description, "Description", 1, 500),
      available: args.available,
    });

    return null;
  },
});

export const remove = mutation({
  args: { toolId: v.id("tools") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool || (tool.ownerId !== user._id && user.role !== "admin")) {
      throw new ConvexError("You can only delete your own listings");
    }

    const approved = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", args.toolId).eq("status", "approved"),
      )
      .take(1);

    if (approved.length > 0) {
      throw new ConvexError("Return the current loan before deleting this listing");
    }

    await ctx.db.delete("tools", args.toolId);
    return null;
  },
});
