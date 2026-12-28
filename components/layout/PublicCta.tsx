"use client";

import { PublicAuthActions } from "@/components/layout/PublicAuthActions";
import Glow from "@/components/ui/glow";

export function PublicCta() {
  return (
    <section className="px-4 py-8 md:py-12">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[1.5rem] border border-border/60 bg-foreground px-5 py-12 text-center text-background sm:rounded-[2rem] sm:px-6 sm:py-16 md:px-16 md:py-24">
        <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center gap-5 sm:gap-6">
          <p className="text-background/60 text-xs tracking-[0.22em] uppercase sm:tracking-[0.28em]">
            Neighborhood board
          </p>
          <h2 className="font-display text-3xl leading-tight text-balance sm:text-4xl md:text-6xl">
            Ready to lend or borrow?
          </h2>
          <p className="text-background/70 max-w-lg text-balance">
            List a tool or request one from a neighbor.
          </p>
          <PublicAuthActions
            signedInLabel="Open dashboard"
            showUserButton={false}
          />
        </div>
        <Glow variant="bottom" className="opacity-80" />
      </div>
    </section>
  );
}
