import Link from "next/link";
import { ModeToggle } from "@/components/ui/mode-toggle";

export function PublicFooter() {
  return (
    <footer className="px-4 pt-8 pb-10">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 border-t border-border/70 pt-8 md:flex-row md:items-end md:justify-between md:gap-8">
        <div className="flex flex-col gap-2">
          <Link href="/" className="font-display text-2xl tracking-tight sm:text-3xl">
            LendLoop
          </Link>
          <p className="text-muted-foreground max-w-sm text-sm">
            Borrow what you need. Lend what you don&apos;t.
          </p>
        </div>
        <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-sm sm:gap-5">
          <a href="#tools" className="hover:text-foreground transition-colors">
            Available tools
          </a>
          <a href="#how-it-works" className="hover:text-foreground transition-colors">
            How it works
          </a>
          <ModeToggle />
        </div>
      </div>
    </footer>
  );
}
