"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { PublicAuthActions } from "@/components/layout/PublicAuthActions";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-border/70 bg-background/75 px-3 py-2 shadow-[0_10px_40px_-24px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:px-4 sm:py-2.5 md:px-5">
        <div className="flex min-w-0 items-center gap-4 md:gap-6">
          <Link href="/" className="font-display truncate text-xl tracking-tight sm:text-2xl">
            LendLoop
          </Link>
          <nav className="text-muted-foreground hidden items-center gap-5 text-sm md:flex">
            <a href="#tools" className="hover:text-foreground transition-colors">
              Available tools
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              How it works
            </a>
          </nav>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden md:block">
            <PublicAuthActions size="default" />
          </div>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="size-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="right">
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <nav className="grid gap-6 text-lg font-medium">
                <Link href="/" className="font-display text-3xl">
                  LendLoop
                </Link>
                <a href="#tools" className="text-muted-foreground hover:text-foreground">
                  Available tools
                </a>
                <a
                  href="#how-it-works"
                  className="text-muted-foreground hover:text-foreground"
                >
                  How it works
                </a>
                <PublicAuthActions />
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
