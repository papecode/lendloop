export const TOOL_CATEGORIES = [
  "power tools",
  "garden",
  "kitchen",
  "camping",
  "other",
] as const;

export type ToolCategory = (typeof TOOL_CATEGORIES)[number];
