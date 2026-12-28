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
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { errorMessage } from "@/lib/errors";

export function LoansPanel({ mode }: { mode: "mine" | "incoming" }) {
  const { query } = useDashboardSearch();
  const mine = useQuery(api.loans.listMine, mode === "mine" ? {} : "skip");
  const incoming = useQuery(
    api.loans.listIncoming,
    mode === "incoming" ? {} : "skip",
  );
  const loans = mode === "mine" ? mine : incoming;
  const approve = useMutation(api.loans.approve);
  const decline = useMutation(api.loans.decline);
  const markReturned = useMutation(api.loans.markReturned);
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!loans) {
      return [];
    }
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return loans;
    }
    return loans.filter(
      (loan) =>
        loan.toolName.toLowerCase().includes(needle) ||
        loan.counterpartName.toLowerCase().includes(needle) ||
        loan.status.toLowerCase().includes(needle),
    );
  }, [loans, query]);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    }
  }

  const title = mode === "mine" ? "My requests" : "Incoming requests";
  const description =
    mode === "mine"
      ? "Track the tools you asked to borrow."
      : "Approve, decline, or mark loans on your tools as returned.";

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {error ? <p className="text-destructive text-sm">{error}</p> : null}
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Only people involved in a loan can see the other person&apos;s name.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loans === undefined ? (
            <Skeleton className="h-24 w-full" />
          ) : filtered.length === 0 ? (
            <p className="text-muted-foreground text-sm">No requests yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tool</TableHead>
                  <TableHead>{mode === "mine" ? "Lender" : "Borrower"}</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((loan) => (
                  <TableRow key={loan._id}>
                    <TableCell className="font-medium">{loan.toolName}</TableCell>
                    <TableCell>{loan.counterpartName}</TableCell>
                    <TableCell>
                      {loan.startDate} to {loan.endDate}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {loan.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="space-x-2 text-right">
                      {mode === "incoming" && loan.status === "pending" ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() =>
                              void run(() =>
                                approve({ loanId: loan._id as Id<"loans"> }),
                              )
                            }
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              void run(() =>
                                decline({ loanId: loan._id as Id<"loans"> }),
                              )
                            }
                          >
                            Decline
                          </Button>
                        </>
                      ) : null}
                      {loan.status === "approved" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void run(() =>
                              markReturned({ loanId: loan._id as Id<"loans"> }),
                            )
                          }
                        >
                          Mark returned
                        </Button>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
