import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const toolCategory = v.union(
  v.literal("power tools"),
  v.literal("garden"),
  v.literal("kitchen"),
  v.literal("camping"),
  v.literal("other"),
);

export const loanStatus = v.union(
  v.literal("pending"),
  v.literal("approved"),
  v.literal("declined"),
  v.literal("returned"),
);

export const automationKind = v.union(
  v.literal("notification"),
  v.literal("reminder"),
);

export const automationStatus = v.union(
  v.literal("sent"),
  v.literal("failed"),
  v.literal("skipped"),
);

export default defineSchema({
  users: defineTable({
    name: v.string(),
    tokenIdentifier: v.string(),
    email: v.optional(v.string()),
    role: v.union(v.literal("user"), v.literal("admin")),
    trustedLender: v.boolean(),
  }).index("by_token", ["tokenIdentifier"]),
  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: toolCategory,
    condition: v.string(),
    description: v.string(),
    available: v.boolean(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_available", ["available"])
    .index("by_category", ["category"]),
  loans: defineTable({
    toolId: v.id("tools"),
    ownerId: v.id("users"),
    borrowerId: v.id("users"),
    startDate: v.string(),
    endDate: v.string(),
    status: loanStatus,
    lastReminderDate: v.optional(v.string()),
    lastNotifiedEventId: v.optional(v.string()),
  })
    .index("by_borrower", ["borrowerId"])
    .index("by_owner", ["ownerId"])
    .index("by_tool", ["toolId"])
    .index("by_tool_and_status", ["toolId", "status"])
    .index("by_status", ["status"]),
  automationEvents: defineTable({
    eventId: v.string(),
    loanId: v.id("loans"),
    kind: automationKind,
    status: automationStatus,
    createdAt: v.number(),
  })
    .index("by_event_id", ["eventId"])
    .index("by_loan", ["loanId"]),
});
