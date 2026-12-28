"use client";

import { Show, SignInButton, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

export function PublicAuthActions({
  signInLabel = "Sign in to lend or borrow",
  signedInLabel = "Dashboard",
  size = "lg",
  showUserButton = true,
  hideWhenSignedIn = false,
}: {
  signInLabel?: string;
  signedInLabel?: string;
  size?: "default" | "lg";
  showUserButton?: boolean;
  hideWhenSignedIn?: boolean;
}) {
  return (
    <Suspense>
      <Show when="signed-out">
        <SignInButton mode="modal">
          <Button size={size} className="w-full rounded-full px-5 sm:w-auto">
            {signInLabel}
          </Button>
        </SignInButton>
      </Show>
      {hideWhenSignedIn ? null : (
        <Show when="signed-in">
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <Button
              size={size}
              variant="outline"
              className="flex-1 rounded-full px-5 text-foreground sm:flex-none"
              asChild
            >
              <Link href="/dashboard">{signedInLabel}</Link>
            </Button>
            {showUserButton ? <UserButton /> : null}
          </div>
        </Show>
      )}
    </Suspense>
  );
}
