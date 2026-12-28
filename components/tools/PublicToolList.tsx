"use client";

import { useQuery } from "convex/react";
import {
  CookingPot,
  Drill,
  Flower2,
  Package,
  Tent,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToday } from "@/lib/today";

const categoryIcons = {
  "power tools": Drill,
  garden: Flower2,
  kitchen: CookingPot,
  camping: Tent,
  other: Package,
} as const;

export function PublicToolList() {
  const today = useToday();
  const tools = useQuery(
    api.tools.listAvailable,
    today ? { today } : "skip",
  );

  if (tools === undefined) {
    return (
      <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="flex flex-col gap-4 rounded-[1.5rem] border border-border/70 bg-card/70 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-6"
          >
            <div className="flex items-center gap-4">
              <Skeleton className="size-12 rounded-2xl" />
              <Skeleton className="h-5 w-36" />
            </div>
            <Skeleton className="h-6 w-20 rounded-full" />
          </div>
        ))}
      </div>
    );
  }

  if (tools.length === 0) {
    return (
      <div className="w-full rounded-[1.5rem] border border-dashed border-border px-6 py-16 text-center">
        <p className="font-display text-3xl">No tools available right now</p>
        <p className="text-muted-foreground mt-3">
          Check back soon, or sign in to list something neighbors can borrow.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
      {tools.map((tool) => {
        const Icon = categoryIcons[tool.category];
        return (
          <li key={tool._id}>
            <article className="group flex flex-col gap-4 rounded-[1.5rem] border border-border/70 bg-card/80 px-4 py-5 shadow-[0_20px_50px_-36px_rgba(0,0,0,0.55)] transition-all hover:-translate-y-0.5 hover:border-brand/40 sm:flex-row sm:items-center sm:justify-between sm:px-5 sm:py-6">
              <div className="flex min-w-0 items-center gap-4">
                <div className="bg-brand/10 text-brand flex size-12 shrink-0 items-center justify-center rounded-2xl">
                  <Icon className="size-5" />
                </div>
                <h3 className="truncate text-lg font-medium tracking-tight">{tool.name}</h3>
              </div>
              <Badge variant="brand-secondary" className="w-fit capitalize">
                {tool.category}
              </Badge>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
