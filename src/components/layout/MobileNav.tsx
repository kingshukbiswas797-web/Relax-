"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

export type NavLinkItem = {
  href: string;
  label: string;
};

export interface MobileNavProps {
  links: readonly NavLinkItem[];
  currentPath: string;
  businessName: string;
  locality: string;
}

const FOCUSABLE_SELECTOR =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.getAttribute("aria-hidden") !== "true" &&
      el.tabIndex !== -1 &&
      el.getClientRects().length > 0
  );
}

export function MobileNav({
  links,
  currentPath,
  businessName,
  locality,
}: MobileNavProps) {
  const [drawerState, setDrawerState] = React.useState<{
    isOpen: boolean;
    path: string;
  }>({
    isOpen: false,
    path: currentPath,
  });
  const open = drawerState.isOpen && drawerState.path === currentPath;
  const drawerId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const drawerRef = React.useRef<HTMLElement>(null);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  const close = React.useCallback(() => {
    setDrawerState({ isOpen: false, path: currentPath });
    window.setTimeout(() => {
      triggerRef.current?.focus();
    }, 0);
  }, [currentPath]);

  const setOpenForCurrentPath = React.useCallback(
    (nextOpen: boolean) => {
      setDrawerState({ isOpen: nextOpen, path: currentPath });
    },
    [currentPath]
  );

  React.useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeRef.current?.focus();
    }, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }

      if (event.key !== "Tab") return;

      const container = drawerRef.current;
      if (!container) return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      if (focusables.length === 1) {
        event.preventDefault();
        focusables[0].focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (!active || !container.contains(active)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }

      if (event.shiftKey) {
        if (active === first || active === container) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, close]);

  return (
    <div className="xl:hidden">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={drawerId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        onClick={() => setOpenForCurrentPath(!open)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#4A3728]/25 bg-[#FAF6F0] text-[#4A3728] transition-colors hover:bg-[#4A3728]/8 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 flex justify-end"
        >
          <div
            aria-hidden="true"
            onClick={close}
            className="fixed inset-0 bg-[#2A2A2A]/55"
          />
          <nav
            ref={drawerRef}
            tabIndex={-1}
            id={drawerId}
            aria-label="Mobile navigation"
            className="relative z-10 flex h-full w-full max-w-xs flex-col overflow-y-auto border-l border-[#4A3728]/15 bg-[#F5EFE6] p-5 shadow-2xl focus:outline-none"
          >
            <div className="flex items-center justify-between border-b border-[#4A3728]/15 pb-4">
              <div>
                <p className="font-serif text-2xl font-semibold text-[#4A3728]">
                  {businessName}
                </p>
                <p className="text-xs text-[#2A2A2A]/70">{locality}, West Bengal</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Close navigation menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#4A3728] hover:bg-[#4A3728]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A44A3F]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-4 flex flex-1 flex-col gap-1">
              {links.map((item) => {
                const isActive =
                  item.href === "/"
                    ? currentPath === "/"
                    : currentPath === item.href ||
                      currentPath.startsWith(`${item.href}/`);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={() => setOpenForCurrentPath(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={[
                        "flex min-h-[44px] items-center rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-[#4A3728] text-[#F5EFE6]"
                          : "text-[#2A2A2A] hover:bg-[#4A3728]/10 hover:text-[#4A3728]",
                      ].join(" ")}
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 border-t border-[#4A3728]/15 pt-4 space-y-2.5">
              <Link
                href="/dining#reserve"
                onClick={() => setOpenForCurrentPath(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#A44A3F] px-4 py-2.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#8E3E34]"
              >
                Reserve / Enquire
              </Link>
              <Link
                href="/rooms#enquire"
                onClick={() => setOpenForCurrentPath(false)}
                className="flex min-h-[44px] w-full items-center justify-center rounded-lg border border-[#4A3728]/30 px-4 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:bg-[#4A3728]/8"
              >
                Room Stay Enquiry
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
