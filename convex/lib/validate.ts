import { ConvexError } from "convex/values";

export function assertLength(
  value: string,
  label: string,
  min: number,
  max: number,
) {
  const trimmed = value.trim();
  if (trimmed.length < min || trimmed.length > max) {
    throw new ConvexError(`${label} must be between ${min} and ${max} characters`);
  }
  return trimmed;
}
