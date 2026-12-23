"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MobileNav, type NavLinkItem } from "@/components/layout/MobileNav";

export const PRIMARY_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/menu", label: "Menu" },
  { href: "/dining", label: "Dining" },
  { href: "/rooms", label: "Rooms" },
  { href: "/bar-social", label: "Bar & Social" },
  { href: "/gallery", label: "Gallery" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
] as const;

export interface HeaderProps {
  businessName?: string;
  locality?: string;
}

export function Header({
  businessName = "Relax",
  locality = "Tehatta",
}: HeaderProps) {
  const pathname = usePathname() || "/";

  return (
    <header className="sticky top-0 z-40 border-b border-[#4A3728]/15 bg-[#F5EFE6]/95 pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] backdrop-blur-sm">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex shrink-0 items-baseline gap-2.5 rounded-md py-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A44A3F]"
        >
          <span className="font-serif text-2xl font-semibold tracking-tight text-[#4A3728] sm:text-3xl">
            {businessName}
          </span>
          <span className="hidden text-xs font-medium text-[#4A3728]/70 sm:inline">
            {locality}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden xl:flex xl:items-center xl:gap-1"
        >
          {PRIMARY_NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-[#4A3728] text-[#F5EFE6]"
                    : "text-[#2A2A2A] hover:bg-[#4A3728]/8 hover:text-[#4A3728]",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/dining#reserve"
            className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-lg bg-[#A44A3F] px-3.5 py-2 text-xs font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34] sm:px-4 sm:text-sm"
          >
            <span className="sm:hidden">Reserve</span>
            <span className="hidden sm:inline">Reserve / Enquire</span>
          </Link>

          <MobileNav
            links={PRIMARY_NAV_LINKS}
            currentPath={pathname}
            businessName={businessName}
            locality={locality}
          />
        </div>
      </div>
    </header>
  );
}
