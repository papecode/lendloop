import { auth } from "@clerk/nextjs/server";
import { Suspense } from "react";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";
import { DashboardSearchProvider } from "@/components/dashboard/search-context";
import { TooltipProvider } from "@/components/ui/tooltip";

async function RequireAuth({ children }: { children: React.ReactNode }) {
  await auth.protect();
  return children;
}

export default function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense>
      <RequireAuth>
        <TooltipProvider>
          <DashboardSearchProvider>
            <DashboardShell>{children}</DashboardShell>
          </DashboardSearchProvider>
        </TooltipProvider>
      </RequireAuth>
    </Suspense>
  );
}
