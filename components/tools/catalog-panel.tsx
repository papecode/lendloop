"use client";

import { useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { useDashboardSearch } from "@/components/dashboard/search-context";
import { RequestDialog } from "@/components/loans/request-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { TOOL_CATEGORIES, type ToolCategory } from "@/lib/categories";
import { useToday } from "@/lib/today";

export function CatalogPanel() {
  const { query } = useDashboardSearch();
  const [category, setCategory] = useState<ToolCategory | "all">("all");
  const today = useToday();
  const tools = useQuery(
    api.tools.listCatalog,
    today
      ? {
          today,
          ...(category === "all" ? {} : { category }),
        }
      : "skip",
  );
  const catalog = today ? tools : undefined;
  const [requestTool, setRequestTool] = useState<{
    id: Id<"tools">;
    name: string;
  } | null>(null);

  const filtered = useMemo(() => {
    if (!catalog) {
      return [];
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return catalog;
    }
    return catalog.filter(
      (tool) =>
        tool.name.toLowerCase().includes(needle) ||
        tool.category.toLowerCase().includes(needle) ||
        tool.description.toLowerCase().includes(needle),
    );
  }, [catalog, query]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">All tools</h1>
          <p className="text-muted-foreground text-sm">
            Browse listed tools and request a date range.
          </p>
        </div>
        <Select
          value={category}
          onValueChange={(value) =>
            setCategory(value as ToolCategory | "all")
          }
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {TOOL_CATEGORIES.map((item) => (
              <SelectItem key={item} value={item} className="capitalize">
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catalog</CardTitle>
          <CardDescription>
            Availability updates when a loan is approved or returned.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {catalog === undefined ? (
            <div className="grid gap-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground text-sm">No tools match this view.</p>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Condition</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((tool) => (
                      <TableRow key={tool._id}>
                        <TableCell>
                          <div className="font-medium">{tool.name}</div>
                          <div className="text-muted-foreground max-w-sm truncate text-xs">
                            {tool.description}
                          </div>
                        </TableCell>
                        <TableCell className="capitalize">{tool.category}</TableCell>
                        <TableCell>{tool.condition}</TableCell>
                        <TableCell>
                          <Badge variant={tool.availableNow ? "secondary" : "outline"}>
                            {tool.availableNow ? "Available" : "On loan"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {tool.isOwn ? (
                            <span className="text-muted-foreground text-xs">Your listing</span>
                          ) : (
                            <Button
                              size="sm"
                              disabled={!tool.availableNow}
                              onClick={() =>
                                setRequestTool({ id: tool._id, name: tool.name })
                              }
                            >
                              Request
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="grid gap-3 md:hidden">
                {filtered.map((tool) => (
                  <div
                    key={tool._id}
                    className="rounded-xl border p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{tool.name}</p>
                        <p className="text-muted-foreground text-xs capitalize">
                          {tool.category} · {tool.condition}
                        </p>
                      </div>
                      <Badge variant={tool.availableNow ? "secondary" : "outline"}>
                        {tool.availableNow ? "Available" : "On loan"}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground mt-2 text-sm">
                      {tool.description}
                    </p>
                    <div className="mt-3">
                      {tool.isOwn ? (
                        <span className="text-muted-foreground text-xs">Your listing</span>
                      ) : (
                        <Button
                          size="sm"
                          disabled={!tool.availableNow}
                          onClick={() =>
                            setRequestTool({ id: tool._id, name: tool.name })
                          }
                        >
                          Request
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {requestTool ? (
        <RequestDialog
          toolId={requestTool.id}
          toolName={requestTool.name}
          open
          onOpenChange={(open) => {
            if (!open) {
              setRequestTool(null);
            }
          }}
        />
      ) : null}
    </div>
  );
}
