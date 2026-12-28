"use client";

import { useMutation, useQuery } from "convex/react";
import { useMemo, useState } from "react";
import { useDashboardSearch } from "@/components/dashboard/search-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errorMessage } from "@/lib/errors";

export function AdminPanel() {
  const me = useQuery(api.users.current);
  const isAdmin = me?.role === "admin";
  const { query } = useDashboardSearch();
  const users = useQuery(api.users.listForAdmin, isAdmin ? {} : "skip");
  const loans = useQuery(api.loans.listAll, isAdmin ? {} : "skip");
  const tools = useQuery(api.tools.listAll, isAdmin ? {} : "skip");
  const setTrustedLender = useMutation(api.users.setTrustedLender);
  const removeTool = useMutation(api.tools.remove);
  const [error, setError] = useState<string | null>(null);

  const needle = query.trim().toLowerCase();

  const filteredUsers = useMemo(() => {
    if (!users) {
      return [];
    }
    if (!needle) {
      return users;
    }
    return users.filter((user) => user.name.toLowerCase().includes(needle));
  }, [needle, users]);

  const filteredLoans = useMemo(() => {
    if (!loans) {
      return [];
    }
    if (!needle) {
      return loans;
    }
    return loans.filter(
      (loan) =>
        loan.toolName.toLowerCase().includes(needle) ||
        loan.ownerName.toLowerCase().includes(needle) ||
        loan.borrowerName.toLowerCase().includes(needle) ||
        loan.status.toLowerCase().includes(needle),
    );
  }, [loans, needle]);

  const filteredTools = useMemo(() => {
    if (!tools) {
      return [];
    }
    if (!needle) {
      return tools;
    }
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(needle) ||
        tool.ownerName.toLowerCase().includes(needle) ||
        tool.category.toLowerCase().includes(needle),
    );
  }, [needle, tools]);

  async function onToggleTrusted(userId: Id<"users">, trustedLender: boolean) {
    setError(null);
    try {
      await setTrustedLender({ userId, trustedLender });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  async function onDeleteTool(toolId: Id<"tools">) {
    setError(null);
    try {
      await removeTool({ toolId });
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  if (me === undefined) {
    return <Skeleton className="h-24 w-full" />;
  }

  if (!isAdmin) {
    return (
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-muted-foreground text-sm">
          Admin access is required to view this page.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
        <p className="text-muted-foreground text-sm">
          Review loans, mark trusted lenders, and remove listings.
        </p>
      </div>

      {error ? <p className="text-destructive text-sm">{error}</p> : null}

      <Tabs defaultValue="loans">
        <TabsList>
          <TabsTrigger value="loans">Loans</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="listings">Listings</TabsTrigger>
        </TabsList>

        <TabsContent value="loans">
          <Card>
            <CardHeader>
              <CardTitle>All loans</CardTitle>
              <CardDescription>
                Every request on the board, including both parties.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loans === undefined ? (
                <Skeleton className="h-24 w-full" />
              ) : filteredLoans.length === 0 ? (
                <p className="text-muted-foreground text-sm">No loans yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tool</TableHead>
                      <TableHead>Lender</TableHead>
                      <TableHead>Borrower</TableHead>
                      <TableHead>Dates</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLoans.map((loan) => (
                      <TableRow key={loan._id}>
                        <TableCell>{loan.toolName}</TableCell>
                        <TableCell>{loan.ownerName}</TableCell>
                        <TableCell>{loan.borrowerName}</TableCell>
                        <TableCell>
                          {loan.startDate} to {loan.endDate}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="capitalize">
                            {loan.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users">
          <Card>
            <CardHeader>
              <CardTitle>Users</CardTitle>
              <CardDescription>
                Trusted Lender is stored on the user profile, never sent by the
                client as a role claim.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {users === undefined ? (
                <Skeleton className="h-24 w-full" />
              ) : filteredUsers.length === 0 ? (
                <p className="text-muted-foreground text-sm">No users yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Trusted</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredUsers.map((user) => (
                      <TableRow key={user._id}>
                        <TableCell>{user.name}</TableCell>
                        <TableCell className="capitalize">{user.role}</TableCell>
                        <TableCell>
                          <Badge
                            variant={user.trustedLender ? "secondary" : "outline"}
                          >
                            {user.trustedLender ? "Trusted" : "Standard"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void onToggleTrusted(user._id, !user.trustedLender)
                            }
                          >
                            {user.trustedLender
                              ? "Remove trusted"
                              : "Mark trusted"}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="listings">
          <Card>
            <CardHeader>
              <CardTitle>Listings</CardTitle>
              <CardDescription>
                Admins can remove any listing that is not currently on loan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {tools === undefined ? (
                <Skeleton className="h-24 w-full" />
              ) : filteredTools.length === 0 ? (
                <p className="text-muted-foreground text-sm">No listings yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Owner</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredTools.map((tool) => (
                      <TableRow key={tool._id}>
                        <TableCell>{tool.name}</TableCell>
                        <TableCell>{tool.ownerName}</TableCell>
                        <TableCell className="capitalize">
                          {tool.category}
                        </TableCell>
                        <TableCell>
                          <Badge variant={tool.available ? "secondary" : "outline"}>
                            {tool.available ? "Listed" : "Unlisted"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => void onDeleteTool(tool._id)}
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
        </TabsContent>
      </Tabs>
    </div>
  );
}
