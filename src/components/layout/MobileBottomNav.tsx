"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BedDouble,
  Home,
  Images,
  MapPin,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

type BottomNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

const MOBILE_BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  { href: "/", label: "Home", icon: Home },
  { href: "/menu", label: "Menu", icon: UtensilsCrossed },
  { href: "/gallery", label: "Gallery", icon: Images },
  { href: "/rooms", label: "Rooms", icon: BedDouble },
  { href: "/contact", label: "Contact", icon: MapPin },
] as const;

const NON_KEYBOARD_INPUT_TYPES = new Set([
  "button",
  "checkbox",
  "color",
  "file",
  "hidden",
  "image",
  "radio",
  "range",
  "reset",
  "submit",
]);

function isKeyboardOpeningElement(el: Element | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;

  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type?.toLowerCase() || "text";
    return !NON_KEYBOARD_INPUT_TYPES.has(type);
  }
  return false;
}

export function isAdminRoute(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

export function isActiveBottomNavRoute(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileBottomNav() {
  const pathname = usePathname() || "/";
  const [keyboardOpen, setKeyboardOpen] = React.useState(false);

  React.useEffect(() => {
    let rafId: number | null = null;

    const syncFocusState = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        setKeyboardOpen(isKeyboardOpeningElement(document.activeElement));
      });
    };

    document.addEventListener("focusin", syncFocusState);
    document.addEventListener("focusout", syncFocusState);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      document.removeEventListener("focusin", syncFocusState);
      document.removeEventListener("focusout", syncFocusState);
    };
  }, []);

  if (isAdminRoute(pathname)) {
    return null;
  }

  const handleHomeClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/") {
      event.preventDefault();
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <nav
      aria-label="Mobile quick navigation"
      aria-hidden={keyboardOpen ? true : undefined}
      className={[
        "pointer-events-none fixed inset-x-0 bottom-0 z-40 px-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] transition-all duration-200 md:hidden",
        keyboardOpen ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100",
      ].join(" ")}
    >
      <div
        className={[
          "mx-auto max-w-md rounded-2xl border border-mocha/18 bg-cream/95 px-1.5 py-1.5 shadow-[0_8px_28px_rgba(42,42,42,0.12)] backdrop-blur-md",
          keyboardOpen ? "pointer-events-none" : "pointer-events-auto",
        ].join(" ")}
      >
        <ul className="grid grid-cols-5 gap-1">
          {MOBILE_BOTTOM_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = isActiveBottomNavRoute(pathname, item.href);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  tabIndex={keyboardOpen ? -1 : undefined}
                  aria-current={isActive ? "page" : undefined}
                  onClick={item.href === "/" ? handleHomeClick : undefined}
                  className={[
                    "flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium leading-tight tracking-tight transition-colors duration-200 motion-safe:active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rust",
                    isActive
                      ? "bg-rust/12 font-semibold text-rust"
                      : "text-mocha/80 hover:bg-mocha/6 hover:text-mocha",
                  ].join(" ")}
                >
                  <Icon
                    className="h-5 w-5 shrink-0"
                    strokeWidth={isActive ? 2.15 : 1.75}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
