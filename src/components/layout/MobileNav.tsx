"use client";

import * as React from "react";
import Link from "next/link";
import { MapPin, X } from "lucide-react";

export interface NavLinkItem {
  href: string;
  label: string;
}

export interface MobileNavProps {
  open: boolean;
  onClose: () => void;
  links: NavLinkItem[];
  pathname: string;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
  localityLabel?: string;
}

export function MobileNav({
  open,
  onClose,
  links,
  pathname,
  triggerRef,
  localityLabel = "Tehatta, Nadia",
}: MobileNavProps) {
  const closeButtonRef = React.useRef<HTMLButtonElement>(null);
  const wasOpenRef = React.useRef(false);

  React.useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const focusTimer = window.setTimeout(() => {
        closeButtonRef.current?.focus();
      }, 10);

      function handleKeyDown(event: KeyboardEvent) {
        if (event.key === "Escape") {
          event.preventDefault();
          onClose();
        }
      }

      document.addEventListener("keydown", handleKeyDown);
      return () => {
        window.clearTimeout(focusTimer);
        document.removeEventListener("keydown", handleKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      triggerRef?.current?.focus();
    }
  }, [open, onClose, triggerRef]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation menu"
    >
      <div
        className="fixed inset-0 bg-[#2A2A2A]/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="fixed inset-y-0 right-0 flex w-full max-w-xs flex-col border-l border-[#D5C8B6] bg-[#FAF6F0] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E6DDD0] px-5 py-4">
          <div>
            <span className="font-serif text-2xl font-semibold text-[#4A3728]">
              Relax
            </span>
            <p className="flex items-center gap-1 text-xs text-[#5C534B]">
              <MapPin className="h-3 w-3 text-[#A44A3F]" aria-hidden="true" />
              <span>{localityLabel}</span>
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#4A3728] transition-colors hover:bg-[#E6DDD0] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Primary mobile navigation" className="flex-1 overflow-y-auto px-4 py-5">
          <ul className="space-y-1">
            {links.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onClose}
                    aria-current={isActive ? "page" : undefined}
                    className={[
                      "flex min-h-[44px] items-center rounded-md px-3.5 py-2.5 text-base font-medium transition-colors",
                      isActive
                        ? "bg-[#4A3728] text-[#FAF6F0]"
                        : "text-[#2A2A2A] hover:bg-[#E6DDD0]/70 hover:text-[#4A3728]",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="border-t border-[#E6DDD0] p-4 space-y-2">
          <Link
            href="/dining#reserve-table"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center rounded-md bg-[#A44A3F] px-4 py-2.5 text-sm font-medium text-[#FAF6F0] transition-colors hover:bg-[#8B3D33]"
          >
            Reserve a Table
          </Link>
          <Link
            href="/rooms#room-enquiry"
            onClick={onClose}
            className="flex min-h-[44px] w-full items-center justify-center rounded-md border border-[#4A3728]/35 bg-transparent px-4 py-2.5 text-sm font-medium text-[#4A3728] transition-colors hover:border-[#4A3728] hover:bg-[#E6DDD0]/50"
          >
            Enquire for Rooms
          </Link>
        </div>
      </div>
    </div>
  );
}
