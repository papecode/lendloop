import { ConvexError, v } from "convex/values";
import { internal } from "./_generated/api";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";
import { assertLoanDates, rangesOverlap } from "./lib/dates";
import type { LoanNoticeEvent } from "./lib/n8n";
import { loanStatus } from "./schema";

const LIST_LIMIT = 50;

const loanView = v.object({
  _id: v.id("loans"),
  toolId: v.id("tools"),
  toolName: v.string(),
  startDate: v.string(),
  endDate: v.string(),
  status: loanStatus,
  counterpartName: v.string(),
});

async function approvedLoansForTool(
  ctx: QueryCtx | MutationCtx,
  toolId: Id<"tools">,
) {
  return await ctx.db
    .query("loans")
    .withIndex("by_tool_and_status", (q) =>
      q.eq("toolId", toolId).eq("status", "approved"),
    )
    .take(LIST_LIMIT);
}

function hasApprovedOverlap(
  loans: Doc<"loans">[],
  startDate: string,
  endDate: string,
) {
  return loans.some((loan) =>
    rangesOverlap(loan.startDate, loan.endDate, startDate, endDate),
  );
}

async function toLoanView(
  ctx: QueryCtx,
  loan: Doc<"loans">,
  counterpartId: Id<"users">,
) {
  const tool = await ctx.db.get("tools", loan.toolId);
  const counterpart = await ctx.db.get("users", counterpartId);

  return {
    _id: loan._id,
    toolId: loan.toolId,
    toolName: tool?.name ?? "Removed tool",
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    counterpartName: counterpart?.name ?? "Neighbor",
  };
}

async function scheduleNotice(
  ctx: MutationCtx,
  loanId: Id<"loans">,
  event: LoanNoticeEvent,
  recipientUserId: Id<"users">,
) {
  await ctx.scheduler.runAfter(0, internal.n8n.notifyLoanEvent, {
    loanId,
    event,
    recipientUserId,
  });
}

export const request = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.string(),
    endDate: v.string(),
  },
  returns: v.id("loans"),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    assertLoanDates(args.startDate, args.endDate);

    const tool = await ctx.db.get("tools", args.toolId);
    if (!tool || !tool.available) {
      throw new ConvexError("This tool is not available to borrow");
    }
    if (tool.ownerId === user._id) {
      throw new ConvexError("You cannot borrow your own tool");
    }

    const approved = await approvedLoansForTool(ctx, tool._id);
    if (hasApprovedOverlap(approved, args.startDate, args.endDate)) {
      throw new ConvexError("Those dates overlap an approved loan");
    }

    const loanId = await ctx.db.insert("loans", {
      toolId: tool._id,
      ownerId: tool.ownerId,
      borrowerId: user._id,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
    });

    await scheduleNotice(ctx, loanId, "requested", tool.ownerId);
    return loanId;
  },
});

const adminLoanView = v.object({
  _id: v.id("loans"),
  toolId: v.id("tools"),
  toolName: v.string(),
  startDate: v.string(),
  endDate: v.string(),
  status: loanStatus,
  ownerName: v.string(),
  borrowerName: v.string(),
});

export const listAll = query({
  args: {},
  returns: v.array(adminLoanView),
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const loans = await ctx.db.query("loans").take(LIST_LIMIT);
    const views = [];

    for (const loan of loans) {
      const tool = await ctx.db.get("tools", loan.toolId);
      const owner = await ctx.db.get("users", loan.ownerId);
      const borrower = await ctx.db.get("users", loan.borrowerId);
      views.push({
        _id: loan._id,
        toolId: loan.toolId,
        toolName: tool?.name ?? "Removed tool",
        startDate: loan.startDate,
        endDate: loan.endDate,
        status: loan.status,
        ownerName: owner?.name ?? "Neighbor",
        borrowerName: borrower?.name ?? "Neighbor",
      });
    }

    return views;
  },
});

export const listMine = query({
  args: {},
  returns: v.array(loanView),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .take(LIST_LIMIT);

    const views = [];
    for (const loan of loans) {
      views.push(await toLoanView(ctx, loan, loan.ownerId));
    }
    return views;
  },
});

export const listIncoming = query({
  args: {},
  returns: v.array(loanView),
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .take(LIST_LIMIT);

    const views = [];
    for (const loan of loans) {
      views.push(await toLoanView(ctx, loan, loan.borrowerId));
    }
    return views;
  },
});

export const approve = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan || loan.ownerId !== user._id) {
      throw new ConvexError("You can only approve requests on your own tools");
    }
    if (loan.status !== "pending") {
      throw new ConvexError("Only pending requests can be approved");
    }

    const approved = await approvedLoansForTool(ctx, loan.toolId);
    if (hasApprovedOverlap(approved, loan.startDate, loan.endDate)) {
      throw new ConvexError("Those dates overlap an approved loan");
    }

    await ctx.db.patch("loans", loan._id, { status: "approved" });
    await scheduleNotice(ctx, loan._id, "approved", loan.borrowerId);

    const pending = await ctx.db
      .query("loans")
      .withIndex("by_tool_and_status", (q) =>
        q.eq("toolId", loan.toolId).eq("status", "pending"),
      )
      .take(LIST_LIMIT);

    for (const other of pending) {
      if (
        other._id !== loan._id &&
        rangesOverlap(other.startDate, other.endDate, loan.startDate, loan.endDate)
      ) {
        await ctx.db.patch("loans", other._id, { status: "declined" });
        await scheduleNotice(ctx, other._id, "auto_declined", other.borrowerId);
      }
    }

    return null;
  },
});

export const decline = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan || loan.ownerId !== user._id) {
      throw new ConvexError("You can only decline requests on your own tools");
    }
    if (loan.status !== "pending") {
      throw new ConvexError("Only pending requests can be declined");
    }

    await ctx.db.patch("loans", loan._id, { status: "declined" });
    await scheduleNotice(ctx, loan._id, "declined", loan.borrowerId);
    return null;
  },
});

export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan || (loan.ownerId !== user._id && loan.borrowerId !== user._id)) {
      throw new ConvexError("You can only mark loans you are part of as returned");
    }
    if (loan.status !== "approved") {
      throw new ConvexError("Only approved loans can be marked returned");
    }

    await ctx.db.patch("loans", loan._id, { status: "returned" });
    const recipientUserId =
      user._id === loan.ownerId ? loan.borrowerId : loan.ownerId;
    await scheduleNotice(ctx, loan._id, "returned", recipientUserId);
    return null;
  },
});
