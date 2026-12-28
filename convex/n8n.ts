import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
  env,
  internalAction,
  internalMutation,
  internalQuery,
} from "./_generated/server";
import { signPayload } from "./lib/hmac";
import { isLoanNoticeEvent, notificationEventId } from "./lib/n8n";
import { automationKind, automationStatus, loanStatus } from "./schema";

const LIST_LIMIT = 50;
const MAX_ATTEMPTS = 3;

const noticeEvent = v.union(
  v.literal("requested"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("returned"),
  v.literal("auto_declined"),
);

const notificationPayload = v.object({
  eventId: v.string(),
  event: noticeEvent,
  loanId: v.id("loans"),
  toolName: v.string(),
  startDate: v.string(),
  endDate: v.string(),
  status: loanStatus,
  recipientEmail: v.union(v.string(), v.null()),
  recipientName: v.string(),
});

const overdueLoan = v.object({
  loanId: v.id("loans"),
  toolName: v.string(),
  endDate: v.string(),
  borrowerEmail: v.union(v.string(), v.null()),
  borrowerName: v.string(),
});

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const notificationPayloadFor = internalQuery({
  args: {
    loanId: v.id("loans"),
    event: noticeEvent,
    recipientUserId: v.id("users"),
  },
  returns: v.union(notificationPayload, v.null()),
  handler: async (ctx, args) => {
    if (!isLoanNoticeEvent(args.event)) {
      return null;
    }

    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      return null;
    }

    const recipient = await ctx.db.get("users", args.recipientUserId);
    if (!recipient) {
      return null;
    }

    const tool = await ctx.db.get("tools", loan.toolId);

    return {
      eventId: notificationEventId(loan._id, args.event, loan.status),
      event: args.event,
      loanId: loan._id,
      toolName: tool?.name ?? "Removed tool",
      startDate: loan.startDate,
      endDate: loan.endDate,
      status: loan.status,
      recipientEmail: recipient.email ?? null,
      recipientName: recipient.name,
    };
  },
});

export const listOverdue = internalQuery({
  args: { today: v.string() },
  returns: v.array(overdueLoan),
  handler: async (ctx, args) => {
    const approved = await ctx.db
      .query("loans")
      .withIndex("by_status", (q) => q.eq("status", "approved"))
      .take(LIST_LIMIT);

    const overdue = [];
    for (const loan of approved) {
      if (loan.endDate >= args.today) {
        continue;
      }
      if (loan.lastReminderDate === args.today) {
        continue;
      }

      const tool = await ctx.db.get("tools", loan.toolId);
      const borrower = await ctx.db.get("users", loan.borrowerId);
      overdue.push({
        loanId: loan._id,
        toolName: tool?.name ?? "Removed tool",
        endDate: loan.endDate,
        borrowerEmail: borrower?.email ?? null,
        borrowerName: borrower?.name ?? "Neighbor",
      });
    }

    return overdue;
  },
});

export const recordAutomationEvent = internalMutation({
  args: {
    eventId: v.string(),
    loanId: v.id("loans"),
    kind: automationKind,
    status: automationStatus,
    reminderDate: v.optional(v.string()),
  },
  returns: v.object({
    duplicate: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("automationEvents")
      .withIndex("by_event_id", (q) => q.eq("eventId", args.eventId))
      .unique();

    if (existing) {
      return { duplicate: true };
    }

    const loan = await ctx.db.get("loans", args.loanId);
    if (!loan) {
      throw new Error("Loan not found");
    }

    if (args.status === "failed") {
      return { duplicate: false };
    }

    await ctx.db.insert("automationEvents", {
      eventId: args.eventId,
      loanId: args.loanId,
      kind: args.kind,
      status: args.status,
      createdAt: Date.now(),
    });

    if (args.kind === "notification") {
      await ctx.db.patch("loans", loan._id, {
        lastNotifiedEventId: args.eventId,
      });
    }

    if (args.kind === "reminder" && args.reminderDate) {
      await ctx.db.patch("loans", loan._id, {
        lastReminderDate: args.reminderDate,
      });
    }

    return { duplicate: false };
  },
});

export const notifyLoanEvent = internalAction({
  args: {
    loanId: v.id("loans"),
    event: noticeEvent,
    recipientUserId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const webhookUrl = env.N8N_WEBHOOK_URL;
    const webhookSecret = env.N8N_WEBHOOK_SECRET;
    if (!webhookUrl || !webhookSecret) {
      console.error("n8n notification skipped: webhook URL or secret is not set", {
        loanId: args.loanId,
        event: args.event,
      });
      return null;
    }

    const payload = await ctx.runQuery(internal.n8n.notificationPayloadFor, {
      loanId: args.loanId,
      event: args.event,
      recipientUserId: args.recipientUserId,
    });

    if (!payload) {
      console.error("n8n notification skipped: loan or recipient missing", {
        loanId: args.loanId,
        event: args.event,
      });
      return null;
    }

    if (!payload.recipientEmail) {
      console.error("n8n notification skipped: recipient has no email", {
        loanId: args.loanId,
        event: args.event,
      });
      await ctx.runMutation(internal.n8n.recordAutomationEvent, {
        eventId: payload.eventId,
        loanId: payload.loanId,
        kind: "notification",
        status: "skipped",
      });
      return null;
    }

    const body = JSON.stringify({
      eventId: payload.eventId,
      event: payload.event,
      loanId: payload.loanId,
      toolName: payload.toolName,
      startDate: payload.startDate,
      endDate: payload.endDate,
      status: payload.status,
      recipientEmail: payload.recipientEmail,
      recipientName: payload.recipientName,
    });

    let lastError = "unknown";
    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        const timestamp = String(Date.now());
        const signature = await signPayload(webhookSecret, timestamp, body);
        const response = await fetch(webhookUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-LendLoop-Timestamp": timestamp,
            "X-LendLoop-Signature": signature,
          },
          body,
        });

        if (response.ok) {
          return null;
        }

        lastError = `status ${response.status}`;
      } catch {
        lastError = "network error";
      }

      if (attempt < MAX_ATTEMPTS) {
        await sleep(250 * attempt);
      }
    }

    console.error("n8n notification failed after retries", {
      loanId: args.loanId,
      event: args.event,
      error: lastError,
    });
    return null;
  },
});
