"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  ExternalLink,
  HardDrive,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareHeart,
  Settings,
  Shield,
  Users,
  Utensils,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Badge, Button, useToast } from "@/components/ui";
import { adminFetch } from "./adminApi";
import type {
  AdminOverviewData,
  AdminProfile,
  AdminTabKey,
  RoomAvailabilityRowDTO,
} from "./AdminTypes";
import { AdminUsersPanel } from "./AdminUsersPanel";
import { ContentSettingsPanel } from "./ContentSettingsPanel";
import { DiningAreasManagerPanel } from "./DiningAreasManagerPanel";
import { EnquiriesManagerPanel } from "./EnquiriesManagerPanel";
import { GallerySlotsManagerPanel } from "./GallerySlotsManagerPanel";
import { MenuManagerPanel } from "./MenuManagerPanel";
import { OverviewPanel } from "./OverviewPanel";
import { PromotionsManagerPanel } from "./PromotionsManagerPanel";
import { ReviewsManagerPanel } from "./ReviewsManagerPanel";
import { RoomsManagerPanel } from "./RoomsManagerPanel";

interface NavItem {
  key: AdminTabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "enquiries", label: "Enquiries & Messages", icon: Inbox },
  { key: "menu", label: "Menu & Categories", icon: UtensilsCrossed },
  { key: "rooms", label: "Rooms & Availability", icon: BedDouble },
  { key: "dining", label: "Dining Areas", icon: Utensils },
  { key: "gallery", label: "Gallery & 11 Slots", icon: ImageIcon },
  { key: "reviews", label: "Reviews", icon: MessageSquareHeart },
  { key: "promotions", label: "Promotions", icon: Megaphone },
  { key: "settings", label: "Content & Settings", icon: Settings },
  { key: "users", label: "Admin Users", icon: Users, adminOnly: true },
];

export interface AdminDashboardShellProps {
  admin: AdminProfile;
  initialStorageMode: "cloudinary" | "local";
  initialAvailability?: RoomAvailabilityRowDTO[];
}

export function AdminDashboardShell({
  admin,
  initialStorageMode,
  initialAvailability = [],
}: AdminDashboardShellProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = React.useState<AdminTabKey>("overview");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [storageMode, setStorageMode] = React.useState<"cloudinary" | "local">(
    initialStorageMode
  );
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    if (!drawerOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawerOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await adminFetch("/api/admin/auth/logout", { method: "POST" });
    } catch {
      // Proceed to login even if cookie clear failed
    } finally {
      showToast({ title: "Signed out of Relax CMS", variant: "info" });
      router.replace("/admin/login");
      router.refresh();
    }
  }

  function selectTab(tab: AdminTabKey) {
    setActiveTab(tab);
    setDrawerOpen(false);
  }

  const handleOverviewLoaded = React.useCallback((overview: AdminOverviewData) => {
    setStorageMode(overview.storageMode);
  }, []);

  const navList = (
    <nav aria-label="CMS sections" className="space-y-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.key;
        const lockedForStaff = item.adminOnly && admin.role !== "ADMIN";

        return (
          <button
            key={item.key}
            type="button"
            onClick={() => selectTab(item.key)}
            aria-current={isActive ? "page" : undefined}
            className={[
              "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors cursor-pointer",
              isActive
                ? "bg-[#4A3728] text-[#FAF6F0]"
                : "text-[#2A2A2A] hover:bg-[#E6DDD0]/80 hover:text-[#4A3728]",
            ].join(" ")}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </span>
            {lockedForStaff && (
              <Lock
                className={`h-3.5 w-3.5 shrink-0 ${
                  isActive ? "text-[#FAF6F0]/80" : "text-[#5C534B]"
                }`}
                aria-label="Admin only"
              />
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#F5EFE6] text-[#2A2A2A]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#D5C8B6] bg-[#FAF6F0]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              aria-expanded={drawerOpen}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728] hover:border-[#4A3728] lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-serif text-xl font-bold text-[#4A3728] sm:text-2xl truncate">
                  Relax CMS
                </span>
                <Badge variant={admin.role === "ADMIN" ? "mocha" : "default"}>
                  <Shield className="h-3 w-3" aria-hidden="true" />
                  {admin.role}
                </Badge>
              </div>
              <p className="hidden text-xs text-[#5C534B] sm:block truncate">
                Signed in as {admin.name} ({admin.email})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant={storageMode === "cloudinary" ? "sage" : "outline"}
              className="hidden md:inline-flex"
            >
              <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
              {storageMode === "cloudinary" ? "Cloudinary" : "Local Storage"}
            </Badge>

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[#D5C8B6] bg-[#FAF6F0] px-3 py-2 text-xs font-medium text-[#4A3728] transition-colors hover:border-[#4A3728]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Public Site
            </Link>

            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={loggingOut}
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Mobile/Tablet Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-[#2A2A2A]/55"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            className="flex h-full w-72 max-w-[85vw] flex-col border-r border-[#D5C8B6] bg-[#FAF6F0] p-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E6DDD0] pb-3 mb-4">
              <div>
                <p className="font-serif text-xl font-bold text-[#4A3728]">
                  Relax CMS
                </p>
                <p className="text-xs text-[#5C534B]">{admin.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close navigation"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#4A3728] hover:bg-[#E6DDD0] cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navList}</div>
            <div className="border-t border-[#E6DDD0] pt-3 mt-3">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[44px] items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-[#4A3728] hover:bg-[#E6DDD0]"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
                View Public Website
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[248px_1fr]">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-lg border border-[#D5C8B6] bg-[#FAF6F0] p-3 shadow-xs">
            {navList}
          </div>
        </aside>

        {/* Active Workspace Panel */}
        <div className="min-w-0 space-y-6">
          {/* Quick Mobile/Tablet Horizontal Section Switcher */}
          <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`min-h-[40px] shrink-0 rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "border-[#4A3728] bg-[#4A3728] text-[#FAF6F0]"
                      : "border-[#D5C8B6] bg-[#FAF6F0] text-[#4A3728]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {activeTab === "overview" && (
            <OverviewPanel
              role={admin.role}
              onNavigateTab={selectTab}
              onOverviewLoaded={handleOverviewLoaded}
            />
          )}
          {activeTab === "menu" && <MenuManagerPanel />}
          {activeTab === "rooms" && (
            <RoomsManagerPanel initialAvailability={initialAvailability} />
          )}
          {activeTab === "dining" && <DiningAreasManagerPanel />}
          {activeTab === "enquiries" && <EnquiriesManagerPanel />}
          {activeTab === "gallery" && <GallerySlotsManagerPanel />}
          {activeTab === "reviews" && <ReviewsManagerPanel role={admin.role} />}
          {activeTab === "promotions" && <PromotionsManagerPanel />}
          {activeTab === "settings" && (
            <ContentSettingsPanel role={admin.role} onNavigateTab={selectTab} />
          )}
          {activeTab === "users" && <AdminUsersPanel currentAdmin={admin} />}
        </div>
      </div>
    </div>
  );
}
