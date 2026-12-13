"use client";

import * as React from "react";
import {
  BedDouble,
  CalendarClock,
  HardDrive,
  Image as ImageIcon,
  Mail,
  MessageSquareHeart,
  RefreshCw,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Skeleton,
} from "@/components/ui";
import { AdminApiError, adminFetch } from "./adminApi";
import type { AdminOverviewData, AdminRole, AdminTabKey } from "./AdminTypes";

export interface OverviewPanelProps {
  role: AdminRole;
  onNavigateTab: (tab: AdminTabKey) => void;
  onOverviewLoaded?: (data: AdminOverviewData) => void;
}

export function OverviewPanel({
  role,
  onNavigateTab,
  onOverviewLoaded,
}: OverviewPanelProps) {
  const [data, setData] = React.useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadOverview = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<AdminOverviewData>("/api/admin");
      setData(res.data);
      onOverviewLoaded?.(res.data);
    } catch (err) {
      setError(
        err instanceof AdminApiError
          ? err.message
          : "Failed to load dashboard overview."
      );
    } finally {
      setLoading(false);
    }
  }, [onOverviewLoaded]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<AdminOverviewData>("/api/admin");
        if (!active) return;
        setData(res.data);
        setError(null);
        onOverviewLoaded?.(res.data);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError
            ? err.message
            : "Failed to load dashboard overview."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [onOverviewLoaded]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 w-full rounded-lg" />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <ErrorState
        description={error}
        action={
          <Button variant="outline" onClick={() => void loadOverview()}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        }
      />
    );
  }

  if (!data) return null;

  const pendingCards: Array<{
    title: string;
    count: number;
    description: string;
    tab: AdminTabKey;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      title: "Pending Room Enquiries",
      count: data.counts.pendingRoomEnquiries,
      description: "Awaiting staff confirmation & date check",
      tab: "enquiries",
      icon: BedDouble,
    },
    {
      title: "Pending Table Reservations",
      count: data.counts.pendingTableReservations,
      description: "Dining table requests to confirm",
      tab: "enquiries",
      icon: CalendarClock,
    },
    {
      title: "Pending Guest Reviews",
      count: data.counts.pendingTestimonials,
      description: "Testimonials awaiting moderation",
      tab: "reviews",
      icon: MessageSquareHeart,
    },
    {
      title: "Pending Contact Messages",
      count: data.counts.pendingContactMessages,
      description: "Guest messages needing reply",
      tab: "enquiries",
      icon: Mail,
    },
  ];

  const catalogCards: Array<{
    title: string;
    count: number;
    tab: AdminTabKey;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      title: "Menu Items",
      count: data.counts.totalMenuItems,
      tab: "menu",
      icon: UtensilsCrossed,
    },
    {
      title: "AC Rooms",
      count: data.counts.totalRooms,
      tab: "rooms",
      icon: BedDouble,
    },
    {
      title: "Dining Areas",
      count: data.counts.totalDiningAreas,
      tab: "dining",
      icon: Utensils,
    },
    {
      title: "Gallery Photos",
      count: data.counts.totalGalleryImages,
      tab: "gallery",
      icon: ImageIcon,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Operations Overview
          </h2>
          <p className="text-sm text-[#5C534B]">
            Live hospitality queues, catalog totals, and media storage status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={data.storageMode === "cloudinary" ? "sage" : "default"}>
            <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
            Storage: {data.storageMode === "cloudinary" ? "Cloudinary CDN" : "Local Disk"}
          </Badge>
          <Badge variant={role === "ADMIN" ? "mocha" : "outline"}>
            Role: {role}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void loadOverview()}
            isLoading={loading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      <section aria-labelledby="pending-queues-heading" className="space-y-3">
        <h3
          id="pending-queues-heading"
          className="font-serif text-xl font-semibold text-[#4A3728]"
        >
          Pending Action Queues
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {pendingCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} elevated className="flex flex-col justify-between">
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <CardTitle className="text-base font-semibold text-[#4A3728]">
                      {item.title}
                    </CardTitle>
                    <Icon className="h-5 w-5 shrink-0 text-[#A44A3F]" aria-hidden="true" />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-serif text-4xl font-bold text-[#4A3728]">
                      {item.count}
                    </span>
                    <Badge variant={item.count > 0 ? "pending" : "sage"}>
                      {item.count > 0 ? "Needs review" : "All caught up"}
                    </Badge>
                  </div>
                  <p className="text-xs text-[#5C534B]">{item.description}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onNavigateTab(item.tab)}
                    className="w-full"
                  >
                    Open Queue
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="catalog-summary-heading" className="space-y-3">
        <h3
          id="catalog-summary-heading"
          className="font-serif text-xl font-semibold text-[#4A3728]"
        >
          Property &amp; Menu Catalog
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {catalogCards.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardContent className="flex items-center justify-between gap-3 pt-5">
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-[#5C534B]">{item.title}</p>
                    <p className="font-serif text-3xl font-bold text-[#4A3728]">
                      {item.count}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Icon className="h-5 w-5 text-[#4A3728]" aria-hidden="true" />
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onNavigateTab(item.tab)}
                    >
                      Manage
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
