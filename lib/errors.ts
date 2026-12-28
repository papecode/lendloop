import { ConvexError } from "convex/values";

export function errorMessage(error: unknown) {
  if (error instanceof ConvexError && typeof error.data === "string") {
    return error.data;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return "Something went wrong";
}
