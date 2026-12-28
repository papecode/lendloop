import { Suspense } from "react";
import { CatalogPanel } from "@/components/tools/catalog-panel";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground text-sm">Loading...</p>}>
      <CatalogPanel />
    </Suspense>
  );
}
