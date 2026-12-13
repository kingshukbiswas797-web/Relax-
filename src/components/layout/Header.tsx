"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { MobileNav, type NavLinkItem } from "./MobileNav";

export const PUBLIC_NAV_LINKS: NavLinkItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/menu", label: "Menu" },
  { href: "/dining", label: "Dining" },
  { href: "/rooms", label: "Rooms" },
  { href: "/bar-social", label: "Bar & Social" },
  { href: "/gallery", label: "Gallery" },
  { href: "/reviews", label: "Reviews" },
  { href: "/contact", label: "Contact" },
];

export interface HeaderProps {
  brandName?: string;
  localityLabel?: string;
}

export function Header({
  brandName = "Relax",
  localityLabel = "Tehatta, Nadia",
}: HeaderProps) {
  const pathname = usePathname() || "/";
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const menuButtonRef = React.useRef<HTMLButtonElement>(null);

  if (pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6DDD0] bg-[#F5EFE6]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex items-baseline gap-2.5 rounded-md py-1 pr-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A44A3F]"
        >
          <span className="font-serif text-2xl font-bold tracking-tight text-[#4A3728] sm:text-3xl">
            {brandName}
          </span>
          <span className="hidden text-xs font-medium text-[#5C534B] sm:inline">
            {localityLabel}
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex lg:items-center lg:gap-1">
          {PUBLIC_NAV_LINKS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={[
                  "inline-flex min-h-[40px] items-center rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap",
                  isActive
                    ? "bg-[#4A3728] text-[#FAF6F0]"
                    : "text-[#2A2A2A] hover:bg-[#E6DDD0]/70 hover:text-[#4A3728]",
                ].join(" ")}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/dining#reserve-table"
            className="hidden sm:inline-flex min-h-[42px] items-center justify-center rounded-md bg-[#A44A3F] px-4 py-2 text-sm font-medium text-[#FAF6F0] transition-colors hover:bg-[#8B3D33] whitespace-nowrap"
          >
            Reserve a Table
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] transition-colors hover:border-[#4A3728] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <MobileNav
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={PUBLIC_NAV_LINKS}
        pathname={pathname}
        triggerRef={menuButtonRef}
        localityLabel={localityLabel}
      />
    </header>
  );
}
