import { internalMutation } from "./_generated/server";
import { v } from "convex/values";

const DEMO_TOKEN_IDENTIFIER = "seed:lendloop-demo";

const DEMO_TOOLS = [
  {
    name: "Cordless drill",
    category: "power tools" as const,
    condition: "Good",
    description: "18V drill with two batteries.",
  },
  {
    name: "Garden hose",
    category: "garden" as const,
    condition: "Good",
    description: "25 meter hose with spray nozzle.",
  },
  {
    name: "Stand mixer",
    category: "kitchen" as const,
    condition: "Like new",
    description: "Bowl and dough hook included.",
  },
  {
    name: "Two-person tent",
    category: "camping" as const,
    condition: "Good",
    description: "Waterproof tent with rainfly.",
  },
];

export const demoTools = internalMutation({
  args: {},
  returns: v.object({
    inserted: v.number(),
  }),
  handler: async (ctx) => {
    const existingOwner = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", DEMO_TOKEN_IDENTIFIER),
      )
      .unique();

    const ownerId =
      existingOwner?._id ??
      (await ctx.db.insert("users", {
        name: "LendLoop Demo",
        tokenIdentifier: DEMO_TOKEN_IDENTIFIER,
        role: "user",
        trustedLender: false,
      }));

    const ownedTools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .take(50);
    const existingNames = new Set(ownedTools.map((tool) => tool.name));

    let inserted = 0;
    for (const tool of DEMO_TOOLS) {
      if (existingNames.has(tool.name)) {
        continue;
      }
      await ctx.db.insert("tools", {
        ownerId,
        name: tool.name,
        category: tool.category,
        condition: tool.condition,
        description: tool.description,
        available: true,
      });
      inserted += 1;
    }

    return { inserted };
  },
});
