"use client";

import { Authenticated, AuthLoading, Unauthenticated, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

function ProfileGate({ children }: { children: React.ReactNode }) {
  const me = useQuery(api.users.current);

  if (me === undefined || me === null) {
    return <p className="text-muted-foreground text-sm">Loading...</p>;
  }

  return children;
}

export function ConvexAuthGate({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthLoading>
        <p className="text-muted-foreground text-sm">Loading...</p>
      </AuthLoading>
      <Unauthenticated>
        <p className="text-muted-foreground text-sm">
          Your session could not be confirmed. Refresh the page or sign in again.
        </p>
      </Unauthenticated>
      <Authenticated>
        <ProfileGate>{children}</ProfileGate>
      </Authenticated>
    </>
  );
}
