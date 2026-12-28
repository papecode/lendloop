"use client";

import { UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import {
  ArrowLeftRight,
  Inbox,
  LayoutGrid,
  Menu,
  Package,
  Search,
  Shield,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavItem } from "@/components/dashboard/nav-item";
import { useDashboardSearch } from "@/components/dashboard/search-context";
import { ConvexAuthGate } from "@/components/providers/ConvexAuthGate";
import { api } from "@/convex/_generated/api";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/ui/mode-toggle";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const links = [
  { href: "/dashboard", label: "All tools", icon: LayoutGrid },
  { href: "/listings", label: "My listings", icon: Package },
  { href: "/requests", label: "My requests", icon: ArrowLeftRight },
  { href: "/incoming", label: "Incoming requests", icon: Inbox },
] as const;

const adminLink = { href: "/admin", label: "Admin", icon: Shield } as const;

function currentLabel(pathname: string) {
  if (pathname === adminLink.href) {
    return adminLink.label;
  }
  return links.find((link) => link.href === pathname)?.label ?? "Dashboard";
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { query, setQuery } = useDashboardSearch();
  const me = useQuery(api.users.current);
  const navLinks = me?.role === "admin" ? [...links, adminLink] : links;
  const label = currentLabel(pathname);

  return (
    <div className="flex min-h-screen w-full bg-muted/40">
      <aside className="fixed inset-y-0 left-0 z-10 hidden w-14 flex-col border-r bg-background sm:flex">
        <nav className="flex flex-col items-center gap-4 px-2 py-5">
          <Link
            href="/dashboard"
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-foreground text-background"
          >
            <Package className="size-4" />
            <span className="sr-only">LendLoop</span>
          </Link>
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavItem key={link.href} href={link.href} label={link.label}>
                <Icon className="size-5" />
              </NavItem>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-h-screen w-full flex-col sm:pl-14">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background px-4 sm:h-16 sm:px-6">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="icon" variant="outline" className="sm:hidden">
                <Menu className="size-5" />
                <span className="sr-only">Toggle navigation menu</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="sm:max-w-xs">
              <SheetTitle className="sr-only">Navigation menu</SheetTitle>
              <nav className="grid gap-4 text-base font-medium">
                <Link href="/dashboard" className="font-display text-2xl">
                  LendLoop
                </Link>
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="flex items-center gap-3 text-muted-foreground hover:text-foreground"
                    >
                      <Icon className="size-5" />
                      {link.label}
                    </Link>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <Breadcrumb className="hidden md:flex">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{label}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>

          <div className="relative ml-auto w-full max-w-xs">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search this page..."
              className="pl-8"
            />
          </div>
          <ModeToggle />
          <UserButton />
        </header>
        <main className="flex-1 p-4 sm:p-6">
          <ConvexAuthGate>{children}</ConvexAuthGate>
        </main>
      </div>
    </div>
  );
}
