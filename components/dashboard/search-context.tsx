"use client";

import { createContext, useContext, useMemo, useState } from "react";

const DashboardSearchContext = createContext<{
  query: string;
  setQuery: (value: string) => void;
} | null>(null);

export function DashboardSearchProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const value = useMemo(() => ({ query, setQuery }), [query]);

  return (
    <DashboardSearchContext.Provider value={value}>
      {children}
    </DashboardSearchContext.Provider>
  );
}

export function useDashboardSearch() {
  const context = useContext(DashboardSearchContext);
  if (!context) {
    throw new Error("useDashboardSearch must be used within DashboardSearchProvider");
  }
  return context;
}
