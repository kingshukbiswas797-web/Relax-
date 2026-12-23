"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { isAdminRoute } from "@/components/layout/MobileBottomNav";

export function FooterShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "/";
  const isAdmin = isAdminRoute(pathname);

  return (
    <footer
      className={[
        "border-t border-[#4A3728]/20 bg-[#4A3728] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] text-[#F5EFE6]",
        isAdmin ? "" : "max-md:pb-[calc(6rem+env(safe-area-inset-bottom))]",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </footer>
  );
}
