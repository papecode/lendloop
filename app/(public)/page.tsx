import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { PublicAuthActions } from "@/components/layout/PublicAuthActions";
import { PublicCta } from "@/components/layout/PublicCta";
import { PublicToolList } from "@/components/tools/PublicToolList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import Glow from "@/components/ui/glow";

const steps = [
  {
    number: "01",
    title: "Browse the board",
    body: "See which tools neighbors are offering, by name and category only.",
  },
  {
    number: "02",
    title: "Sign in to request",
    body: "Ask to borrow for a date range, or list something you are not using.",
  },
  {
    number: "03",
    title: "Borrow, then return",
    body: "The lender approves the request. When you are done, the loan is marked returned.",
  },
];

export default function HomePage() {
  return (
    <main>
      <section className="relative overflow-hidden px-4 pt-8 pb-14 sm:pt-10 sm:pb-20 md:pt-16 md:pb-28">
        <Glow variant="above" />
        <div className="relative z-10 mx-auto grid max-w-6xl items-end gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div className="flex flex-col gap-6 sm:gap-8">
            <Badge variant="outline" className="w-fit rounded-full px-3 py-1">
              Neighborhood tool lending
            </Badge>
            <div className="flex flex-col gap-4 sm:gap-5">
              <p className="text-brand text-xs tracking-[0.22em] uppercase sm:text-sm sm:tracking-[0.28em]">
                LendLoop
              </p>
              <h1 className="font-display text-4xl leading-[0.95] text-balance sm:text-5xl md:text-7xl lg:text-8xl">
                Borrow what you need.
                <span className="text-muted-foreground block">
                  Lend what you don&apos;t.
                </span>
              </h1>
              <p className="text-muted-foreground max-w-xl text-base text-balance sm:text-lg">
                A quiet board for the tools already sitting in nearby garages,
                kitchens, and sheds.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <PublicAuthActions hideWhenSignedIn />
              <Button size="lg" variant="outline" className="w-full rounded-full px-5 sm:w-auto" asChild>
                <a href="#tools">
                  Browse available tools
                  <ArrowRight className="size-4" />
                </a>
              </Button>
            </div>
          </div>
          <div className="rounded-[1.5rem] border border-border/70 bg-card/70 p-5 shadow-[0_30px_80px_-48px_rgba(0,0,0,0.55)] backdrop-blur-sm sm:rounded-[2rem] sm:p-6 md:p-8">
            <p className="text-muted-foreground text-xs tracking-[0.2em] uppercase sm:tracking-[0.24em]">
              On the board
            </p>
            <p className="font-display mt-4 text-3xl leading-tight sm:text-4xl">
              Shared tools, without the clutter.
            </p>
            <p className="text-muted-foreground mt-4 text-sm leading-6">
              The public list shows only what you need to decide: the tool name
              and its category. Owner details stay private until you sign in.
            </p>
          </div>
        </div>
      </section>

      <section id="tools" className="scroll-mt-24 px-4 py-12 sm:py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:gap-10">
          <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-brand text-xs tracking-[0.22em] uppercase sm:tracking-[0.28em]">
                Catalog
              </p>
              <h2 className="font-display mt-3 text-3xl sm:text-4xl md:text-5xl">
                Available tools
              </h2>
            </div>
            <p className="text-muted-foreground max-w-sm text-sm">
              A live list from the neighborhood board. Names and categories only.
            </p>
          </div>
          <Suspense
            fallback={
              <p className="text-muted-foreground text-sm">Loading tools...</p>
            }
          >
            <PublicToolList />
          </Suspense>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-24 px-4 py-12 sm:py-16 md:py-24">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 md:gap-10">
          <div>
            <p className="text-brand text-xs tracking-[0.22em] uppercase sm:tracking-[0.28em]">
              Process
            </p>
            <h2 className="font-display mt-3 text-3xl sm:text-4xl md:text-5xl">
              How it works
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step) => (
              <article
                key={step.number}
                className="rounded-[1.5rem] border border-border/70 bg-card/60 p-6"
              >
                <p className="text-brand font-display text-3xl">{step.number}</p>
                <h3 className="mt-6 text-xl font-medium">{step.title}</h3>
                <p className="text-muted-foreground mt-3 text-sm leading-6">
                  {step.body}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <PublicCta />
    </main>
  );
}
