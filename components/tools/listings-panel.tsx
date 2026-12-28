"use client";

import { useMutation, useQuery } from "convex/react";
import { PlusCircle } from "lucide-react";
import { useMemo, useState } from "react";
import { useDashboardSearch } from "@/components/dashboard/search-context";
import {
  ListingFields,
  type ListingFormValues,
} from "@/components/tools/listing-fields";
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
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { errorMessage } from "@/lib/errors";

const emptyForm: ListingFormValues = {
  name: "",
  category: "other",
  condition: "",
  description: "",
  available: true,
};

export function ListingsPanel() {
  const { query } = useDashboardSearch();
  const tools = useQuery(api.tools.listMine);
  const createTool = useMutation(api.tools.create);
  const updateTool = useMutation(api.tools.update);
  const removeTool = useMutation(api.tools.remove);
  const [form, setForm] = useState<ListingFormValues>(emptyForm);
  const [editingId, setEditingId] = useState<Id<"tools"> | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const filtered = useMemo(() => {
    if (!tools) {
      return [];
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return tools;
    }
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(needle) ||
        tool.category.toLowerCase().includes(needle),
    );
  }, [query, tools]);

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setOpen(true);
  }

  function openEdit(tool: NonNullable<typeof tools>[number]) {
    setEditingId(tool._id);
    setForm({
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      available: tool.available,
    });
    setError(null);
    setOpen(true);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      if (editingId) {
        await updateTool({ toolId: editingId, ...form });
      } else {
        await createTool({
          name: form.name,
          category: form.category,
          condition: form.condition,
          description: form.description,
        });
      }
      setOpen(false);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setPending(false);
    }
  }

  async function onDelete(toolId: Id<"tools">) {
    setError(null);
    try {
      await removeTool({ toolId });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My listings</h1>
          <p className="text-muted-foreground text-sm">
            Create, edit, or remove tools you lend.
          </p>
        </div>
        <Button onClick={openCreate}>
          <PlusCircle className="size-4" />
          Add tool
        </Button>
      </div>

      {error && !open ? <p className="text-destructive text-sm">{error}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>Your tools</CardTitle>
          <CardDescription>
            Unlisted tools stay hidden from the catalog.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {tools === undefined ? (
            <Skeleton className="h-24 w-full" />
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground text-sm">No listings yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((tool) => (
                  <TableRow key={tool._id}>
                    <TableCell>
                      <div className="font-medium">{tool.name}</div>
                      <div className="text-muted-foreground text-xs">
                        {tool.condition}
                      </div>
                    </TableCell>
                    <TableCell className="capitalize">{tool.category}</TableCell>
                    <TableCell>
                      <Badge variant={tool.available ? "secondary" : "outline"}>
                        {tool.available ? "Listed" : "Unlisted"}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEdit(tool)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void onDelete(tool._id)}
                      >
                        Delete
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <form onSubmit={onSubmit} className="grid gap-4">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit tool" : "List a tool"}</DialogTitle>
            </DialogHeader>
            <ListingFields
              values={form}
              onChange={setForm}
              showAvailability={Boolean(editingId)}
            />
            {error ? <p className="text-destructive text-sm">{error}</p> : null}
            <DialogFooter>
              <Button type="submit" disabled={pending}>
                {pending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
