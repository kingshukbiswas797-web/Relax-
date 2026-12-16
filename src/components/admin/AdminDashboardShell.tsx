"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  ClipboardList,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MessageSquareHeart,
  RefreshCw,
  Settings,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import {
  getAdminDashboardSnapshotAction,
  logoutAdminAction,
} from "@/app/admin/actions";
import type {
  AdminDashboardSnapshot,
  AdminMetrics,
  AdminTabKey,
} from "@/components/admin/AdminTypes";
import { AdminUsersPanel } from "@/components/admin/AdminUsersPanel";
import { ContentSettingsPanel } from "@/components/admin/ContentSettingsPanel";
import { DiningAreasManagerPanel } from "@/components/admin/DiningAreasManagerPanel";
import { EnquiriesManagerPanel } from "@/components/admin/EnquiriesManagerPanel";
import { GallerySlotsManagerPanel } from "@/components/admin/GallerySlotsManagerPanel";
import { MenuManagerPanel } from "@/components/admin/MenuManagerPanel";
import { OverviewPanel } from "@/components/admin/OverviewPanel";
import { PromotionsManagerPanel } from "@/components/admin/PromotionsManagerPanel";
import { ReviewsManagerPanel } from "@/components/admin/ReviewsManagerPanel";
import { RoomsManagerPanel } from "@/components/admin/RoomsManagerPanel";
import { Badge, Button, useToast } from "@/components/ui";

export interface AdminDashboardShellProps {
  initialData: AdminDashboardSnapshot;
}

type NavItem = {
  key: AdminTabKey;
  label: string;
  adminOnly?: boolean;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
};

const NAV_ITEMS: NavItem[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "enquiries", label: "Enquiries", icon: ClipboardList },
  { key: "menu", label: "Menu & Dishes", icon: UtensilsCrossed },
  { key: "rooms", label: "Rooms & Dates", icon: BedDouble },
  { key: "dining", label: "Dining & Lounge", icon: Sparkles },
  { key: "gallery", label: "Gallery & Slots", icon: ImageIcon },
  { key: "reviews", label: "Reviews", icon: MessageSquareHeart },
  { key: "promotions", label: "Promotions", icon: Sparkles },
  { key: "settings", label: "Content & Settings", icon: Settings },
  { key: "users", label: "Users & Roles", adminOnly: true, icon: Users },
];

export function AdminDashboardShell({ initialData }: AdminDashboardShellProps) {
  const router = useRouter();
  const { pushToast } = useToast();

  const [data, setData] = React.useState<AdminDashboardSnapshot>(initialData);
  const [refreshEpoch, setRefreshEpoch] = React.useState(0);
  const [activeTab, setActiveTab] = React.useState<AdminTabKey>("overview");
  const [refreshing, setRefreshing] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);

  const isAdmin = data.currentUser.role === "ADMIN";
  const visibleNavItems = React.useMemo(
    () => NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin),
    [isAdmin]
  );

  const computedMetrics: AdminMetrics = React.useMemo(
    () => ({
      categoriesCount: data.categories.length,
      menuItemsCount: data.menuItems.length,
      diningAreasCount: data.diningAreas.length,
      roomsCount: data.rooms.length,
      galleryImagesCount: data.galleryImages.length,
      activePromotionsCount: data.promotions.filter((p) => p.isActive).length,
      pendingRoomEnquiries: data.bookingEnquiries.filter(
        (e) => e.status === "PENDING"
      ).length,
      pendingTableReservations: data.tableReservations.filter(
        (r) => r.status === "PENDING"
      ).length,
      pendingTestimonials: data.testimonials.filter(
        (t) => t.status === "PENDING"
      ).length,
      pendingContactMessages: data.contactMessages.filter(
        (c) => c.status === "PENDING"
      ).length,
      totalRoomEnquiries: data.bookingEnquiries.length,
      totalTableReservations: data.tableReservations.length,
      totalApprovedTestimonials: data.testimonials.filter(
        (t) => t.status === "APPROVED"
      ).length,
    }),
    [data]
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await getAdminDashboardSnapshotAction();
      if (!res.ok) {
        if (res.error.code === "UNAUTHORIZED") {
          router.replace("/admin/login");
          return;
        }
        pushToast({
          tone: "error",
          title: "Refresh failed",
          description: res.error.message,
        });
        return;
      }
      setData(res.data);
      setRefreshEpoch((prev) => prev + 1);
      pushToast({ tone: "info", title: "Dashboard refreshed" });
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logoutAdminAction();
      pushToast({ tone: "info", title: "Signed out" });
      router.replace("/admin/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Top Bar */}
      <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-[#4A3728]/15 bg-[#4A3728] p-5 text-[#F5EFE6] sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#F5EFE6]/75 uppercase">
              Relax CMS • Tehatta
            </p>
            <Badge
              variant={isAdmin ? "rust" : "sage"}
              className="border-[#F5EFE6]/25"
            >
              {data.currentUser.role}
            </Badge>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[#F5EFE6] sm:text-3xl">
            Hospitality Management Dashboard
          </h1>
          <p className="mt-0.5 truncate text-xs text-[#F5EFE6]/80">
            Signed in as {data.currentUser.name} ({data.currentUser.email})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#F5EFE6]/30 px-3.5 py-1.5 text-sm font-medium text-[#F5EFE6] transition-colors hover:bg-[#F5EFE6]/10"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            <span>Public Site</span>
          </Link>

          <Button
            variant="outline"
            size="sm"
            loading={refreshing}
            onClick={handleRefresh}
            leftIcon={<RefreshCw className="h-4 w-4" aria-hidden="true" />}
            className="border-[#F5EFE6]/30 text-[#F5EFE6] hover:bg-[#F5EFE6]/10"
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            loading={signingOut}
            onClick={handleSignOut}
            leftIcon={<LogOut className="h-4 w-4" aria-hidden="true" />}
          >
            Sign Out
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] lg:items-start">
        {/* Responsive Navigation */}
        <aside aria-label="Dashboard sections" className="min-w-0">
          {/* Mobile / Tablet wrapped nav */}
          <div className="flex flex-wrap gap-2 lg:hidden">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  aria-current={isActive ? "page" : undefined}
                  className={[
                    "inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                    isActive
                      ? "border-[#4A3728] bg-[#4A3728] text-[#F5EFE6]"
                      : "border-[#4A3728]/20 bg-[#FAF6F0] text-[#4A3728] hover:bg-[#EDE4D7]",
                  ].join(" ")}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Desktop vertical nav */}
          <nav className="hidden rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0] p-2.5 lg:block">
            <ul className="space-y-1">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.key;
                const pendingBadge =
                  item.key === "enquiries"
                    ? computedMetrics.pendingRoomEnquiries +
                      computedMetrics.pendingTableReservations +
                      computedMetrics.pendingContactMessages
                    : item.key === "reviews"
                    ? computedMetrics.pendingTestimonials
                    : 0;

                return (
                  <li key={item.key}>
                    <button
                      type="button"
                      onClick={() => setActiveTab(item.key)}
                      aria-current={isActive ? "page" : undefined}
                      className={[
                        "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition-colors",
                        isActive
                          ? "bg-[#4A3728] text-[#F5EFE6]"
                          : "text-[#4A3728] hover:bg-[#EDE4D7]/80",
                      ].join(" ")}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0" aria-hidden={true} />
                        <span>{item.label}</span>
                      </span>
                      {pendingBadge > 0 ? (
                        <span
                          className={[
                            "inline-flex min-w-[22px] items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold",
                            isActive
                              ? "bg-[#A44A3F] text-[#F5EFE6]"
                              : "bg-[#A44A3F]/15 text-[#A44A3F]",
                          ].join(" ")}
                        >
                          {pendingBadge}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </aside>

        {/* Active Panel */}
        <section className="min-w-0">
          {activeTab === "overview" ? (
            <OverviewPanel
              currentUser={data.currentUser}
              metrics={computedMetrics}
              bookingEnquiries={data.bookingEnquiries}
              tableReservations={data.tableReservations}
              contactMessages={data.contactMessages}
              onNavigateTab={setActiveTab}
            />
          ) : null}

          {activeTab === "enquiries" ? (
            <EnquiriesManagerPanel
              currentUserRole={data.currentUser.role}
              bookingEnquiries={data.bookingEnquiries}
              tableReservations={data.tableReservations}
              contactMessages={data.contactMessages}
              onUpdateBooking={(row) =>
                setData((prev) => ({
                  ...prev,
                  bookingEnquiries: prev.bookingEnquiries.map((b) =>
                    b.id === row.id ? row : b
                  ),
                }))
              }
              onDeleteBooking={(id) =>
                setData((prev) => ({
                  ...prev,
                  bookingEnquiries: prev.bookingEnquiries.filter((b) => b.id !== id),
                }))
              }
              onUpdateReservation={(row) =>
                setData((prev) => ({
                  ...prev,
                  tableReservations: prev.tableReservations.map((t) =>
                    t.id === row.id ? row : t
                  ),
                }))
              }
              onDeleteReservation={(id) =>
                setData((prev) => ({
                  ...prev,
                  tableReservations: prev.tableReservations.filter((t) => t.id !== id),
                }))
              }
              onUpdateContact={(row) =>
                setData((prev) => ({
                  ...prev,
                  contactMessages: prev.contactMessages.map((c) =>
                    c.id === row.id ? row : c
                  ),
                }))
              }
              onDeleteContact={(id) =>
                setData((prev) => ({
                  ...prev,
                  contactMessages: prev.contactMessages.filter((c) => c.id !== id),
                }))
              }
            />
          ) : null}

          {activeTab === "menu" ? (
            <MenuManagerPanel
              currentUserRole={data.currentUser.role}
              categories={data.categories}
              menuItems={data.menuItems}
              onUpsertCategory={(row) =>
                setData((prev) => {
                  const exists = prev.categories.some((c) => c.id === row.id);
                  const categories = exists
                    ? prev.categories.map((c) => (c.id === row.id ? row : c))
                    : [...prev.categories, row];
                  const menuItems = prev.menuItems.map((m) =>
                    m.categoryId === row.id ? { ...m, categoryName: row.name } : m
                  );
                  return { ...prev, categories, menuItems };
                })
              }
              onDeleteCategory={(id) =>
                setData((prev) => ({
                  ...prev,
                  categories: prev.categories.filter((c) => c.id !== id),
                }))
              }
              onUpsertItem={(row) =>
                setData((prev) => {
                  const exists = prev.menuItems.some((m) => m.id === row.id);
                  const menuItems = exists
                    ? prev.menuItems.map((m) => (m.id === row.id ? row : m))
                    : [...prev.menuItems, row];
                  return { ...prev, menuItems };
                })
              }
              onDeleteItem={(id) =>
                setData((prev) => ({
                  ...prev,
                  menuItems: prev.menuItems.filter((m) => m.id !== id),
                }))
              }
            />
          ) : null}

          {activeTab === "rooms" ? (
            <RoomsManagerPanel
              currentUserRole={data.currentUser.role}
              rooms={data.rooms}
              onUpsertRoom={(row) =>
                setData((prev) => {
                  const exists = prev.rooms.some((r) => r.id === row.id);
                  const rooms = exists
                    ? prev.rooms.map((r) => (r.id === row.id ? row : r))
                    : [...prev.rooms, row];
                  return { ...prev, rooms };
                })
              }
              onDeleteRoom={(id) =>
                setData((prev) => ({
                  ...prev,
                  rooms: prev.rooms.filter((r) => r.id !== id),
                }))
              }
              onUpdateAvailability={(roomId, rows) =>
                setData((prev) => ({
                  ...prev,
                  rooms: prev.rooms.map((r) =>
                    r.id === roomId ? { ...r, availability: rows } : r
                  ),
                }))
              }
            />
          ) : null}

          {activeTab === "dining" ? (
            <DiningAreasManagerPanel
              currentUserRole={data.currentUser.role}
              diningAreas={data.diningAreas}
              onUpsertArea={(row) =>
                setData((prev) => {
                  const exists = prev.diningAreas.some((a) => a.id === row.id);
                  const diningAreas = exists
                    ? prev.diningAreas.map((a) => (a.id === row.id ? row : a))
                    : [...prev.diningAreas, row];
                  return { ...prev, diningAreas };
                })
              }
              onDeleteArea={(id) =>
                setData((prev) => ({
                  ...prev,
                  diningAreas: prev.diningAreas.filter((a) => a.id !== id),
                }))
              }
            />
          ) : null}

          {activeTab === "gallery" ? (
            <GallerySlotsManagerPanel
              key={`gallery-${refreshEpoch}`}
              galleryImages={data.galleryImages}
              imageSlotOverrides={data.settings.imageSlotOverrides}
              onUpsertGalleryImage={(row) =>
                setData((prev) => {
                  const exists = prev.galleryImages.some((g) => g.id === row.id);
                  const galleryImages = exists
                    ? prev.galleryImages.map((g) => (g.id === row.id ? row : g))
                    : [row, ...prev.galleryImages];
                  return { ...prev, galleryImages };
                })
              }
              onDeleteGalleryImage={(id) =>
                setData((prev) => ({
                  ...prev,
                  galleryImages: prev.galleryImages.filter((g) => g.id !== id),
                }))
              }
              onSettingsUpdated={(next) =>
                setData((prev) => ({ ...prev, settings: next }))
              }
            />
          ) : null}

          {activeTab === "reviews" ? (
            <ReviewsManagerPanel
              currentUserRole={data.currentUser.role}
              testimonials={data.testimonials}
              onUpdateTestimonial={(row) =>
                setData((prev) => ({
                  ...prev,
                  testimonials: prev.testimonials.map((t) =>
                    t.id === row.id ? row : t
                  ),
                }))
              }
              onDeleteTestimonial={(id) =>
                setData((prev) => ({
                  ...prev,
                  testimonials: prev.testimonials.filter((t) => t.id !== id),
                }))
              }
            />
          ) : null}

          {activeTab === "promotions" ? (
            <PromotionsManagerPanel
              promotions={data.promotions}
              onUpsertPromotion={(row) =>
                setData((prev) => {
                  const exists = prev.promotions.some((p) => p.id === row.id);
                  const promotions = exists
                    ? prev.promotions.map((p) => (p.id === row.id ? row : p))
                    : [row, ...prev.promotions];
                  return { ...prev, promotions };
                })
              }
              onDeletePromotion={(id) =>
                setData((prev) => ({
                  ...prev,
                  promotions: prev.promotions.filter((p) => p.id !== id),
                }))
              }
            />
          ) : null}

          {activeTab === "settings" ? (
            <ContentSettingsPanel
              key={`settings-${refreshEpoch}`}
              currentUserRole={data.currentUser.role}
              settings={data.settings}
              onSettingsUpdated={(next) =>
                setData((prev) => ({ ...prev, settings: next }))
              }
            />
          ) : null}

          {activeTab === "users" && isAdmin ? (
            <AdminUsersPanel
              currentUserId={data.currentUser.id}
              users={data.adminUsers}
              onUpsertUser={(row) =>
                setData((prev) => {
                  const exists = prev.adminUsers.some((u) => u.id === row.id);
                  const adminUsers = exists
                    ? prev.adminUsers.map((u) => (u.id === row.id ? row : u))
                    : [...prev.adminUsers, row];
                  return { ...prev, adminUsers };
                })
              }
              onDeleteUser={(id) =>
                setData((prev) => ({
                  ...prev,
                  adminUsers: prev.adminUsers.filter((u) => u.id !== id),
                }))
              }
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}
