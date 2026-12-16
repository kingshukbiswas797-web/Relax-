"use client";

import * as React from "react";
import {
  BedDouble,
  CalendarClock,
  Image as ImageIcon,
  Mail,
  MessageSquareHeart,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import type { EnquiryStatus } from "@prisma/client";
import type {
  AdminBookingEnquiryRow,
  AdminContactMessageRow,
  AdminMetrics,
  AdminSessionUser,
  AdminTabKey,
  AdminTableReservationRow,
} from "@/components/admin/AdminTypes";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui";

export interface OverviewPanelProps {
  currentUser: AdminSessionUser;
  metrics: AdminMetrics;
  bookingEnquiries: AdminBookingEnquiryRow[];
  tableReservations: AdminTableReservationRow[];
  contactMessages: AdminContactMessageRow[];
  onNavigateTab: (tab: AdminTabKey) => void;
}

function getEnquiryBadgeVariant(status: EnquiryStatus) {
  switch (status) {
    case "PENDING":
      return "rust" as const;
    case "CONTACTED":
      return "mocha" as const;
    case "RESOLVED":
      return "sage" as const;
    case "ARCHIVED":
      return "oat" as const;
  }
}

export function OverviewPanel({
  currentUser,
  metrics,
  bookingEnquiries,
  tableReservations,
  contactMessages,
  onNavigateTab,
}: OverviewPanelProps) {
  const recentBookings = bookingEnquiries.slice(0, 5);
  const recentReservations = tableReservations.slice(0, 5);
  const recentContacts = contactMessages.slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#4A3728]/15 bg-[#FAF6F0] p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#A44A3F] uppercase">
              Operations Overview
            </p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-[#4A3728] sm:text-3xl">
              Welcome, {currentUser.name}
            </h2>
            <p className="mt-1 text-sm text-[#2A2A2A]/80">
              All room and table requests start as{" "}
              <strong className="font-semibold text-[#4A3728]">PENDING</strong>{" "}
              and are never auto-confirmed—coordinate directly with guests before
              marking enquiries contacted or resolved.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              size="sm"
              onClick={() => onNavigateTab("enquiries")}
            >
              Review Enquiries
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab("reviews")}
            >
              Moderate Reviews
            </Button>
          </div>
        </div>
      </div>

      {/* Pending Action Counters */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card tone="warm" className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#4A3728]/70 uppercase">
                Pending Room Enquiries
              </span>
              <BedDouble className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
            </div>
            <CardTitle className="mt-2 text-3xl text-[#4A3728]">
              {metrics.pendingRoomEnquiries}
            </CardTitle>
            <CardDescription>
              {metrics.totalRoomEnquiries} total room requests
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-[#A44A3F]"
              onClick={() => onNavigateTab("enquiries")}
            >
              Manage room requests →
            </Button>
          </CardContent>
        </Card>

        <Card tone="warm" className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#4A3728]/70 uppercase">
                Pending Table Requests
              </span>
              <CalendarClock className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
            </div>
            <CardTitle className="mt-2 text-3xl text-[#4A3728]">
              {metrics.pendingTableReservations}
            </CardTitle>
            <CardDescription>
              {metrics.totalTableReservations} total dining enquiries
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-[#A44A3F]"
              onClick={() => onNavigateTab("enquiries")}
            >
              Manage table requests →
            </Button>
          </CardContent>
        </Card>

        <Card tone="warm" className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#4A3728]/70 uppercase">
                Reviews Awaiting Moderation
              </span>
              <MessageSquareHeart
                className="h-4 w-4 text-[#A44A3F]"
                aria-hidden="true"
              />
            </div>
            <CardTitle className="mt-2 text-3xl text-[#4A3728]">
              {metrics.pendingTestimonials}
            </CardTitle>
            <CardDescription>
              {metrics.totalApprovedTestimonials} published guest reviews
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-[#A44A3F]"
              onClick={() => onNavigateTab("reviews")}
            >
              Moderate reviews →
            </Button>
          </CardContent>
        </Card>

        <Card tone="warm" className="flex flex-col justify-between">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wider text-[#4A3728]/70 uppercase">
                Pending Contact Messages
              </span>
              <Mail className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
            </div>
            <CardTitle className="mt-2 text-3xl text-[#4A3728]">
              {metrics.pendingContactMessages}
            </CardTitle>
            <CardDescription>Direct enquiries from Contact page</CardDescription>
          </CardHeader>
          <CardContent className="pt-0">
            <Button
              variant="ghost"
              size="sm"
              className="px-0 text-[#A44A3F]"
              onClick={() => onNavigateTab("enquiries")}
            >
              Open inbox →
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Catalog Summary */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <button
          type="button"
          onClick={() => onNavigateTab("menu")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <UtensilsCrossed className="h-4 w-4 text-[#4A3728]/75" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.categoriesCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Menu Categories</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("menu")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <UtensilsCrossed className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.menuItemsCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Menu Dishes</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("dining")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <Sparkles className="h-4 w-4 text-[#7B8B6F]" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.diningAreasCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Dining &amp; Lounge Spaces</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("rooms")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <BedDouble className="h-4 w-4 text-[#4A3728]" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.roomsCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Room Categories</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("gallery")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <ImageIcon className="h-4 w-4 text-[#4A3728]" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.galleryImagesCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Gallery Assets</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab("promotions")}
          className="rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 text-left transition-colors hover:border-[#A44A3F]/50"
        >
          <Sparkles className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl font-semibold text-[#4A3728]">
            {metrics.activePromotionsCount}
          </p>
          <p className="text-xs text-[#2A2A2A]/75">Active Promotions</p>
        </button>
      </div>

      {/* Recent Activity Feeds */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card tone="warm">
          <CardHeader>
            <CardTitle className="text-xl text-[#4A3728]">
              Recent Room Enquiries
            </CardTitle>
            <CardDescription>Latest stay requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentBookings.length === 0 ? (
              <p className="text-sm text-[#2A2A2A]/70">No room enquiries yet.</p>
            ) : (
              recentBookings.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#4A3728]/10 bg-[#F5EFE6]/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#4A3728]">
                        {item.guestName}
                      </p>
                      <p className="text-xs text-[#2A2A2A]/75">
                        {item.enquiryReference} • {item.checkInDate} → {item.checkOutDate}
                      </p>
                    </div>
                    <Badge variant={getEnquiryBadgeVariant(item.status)}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card tone="warm">
          <CardHeader>
            <CardTitle className="text-xl text-[#4A3728]">
              Recent Table Enquiries
            </CardTitle>
            <CardDescription>Latest dining table requests</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentReservations.length === 0 ? (
              <p className="text-sm text-[#2A2A2A]/70">
                No table reservation enquiries yet.
              </p>
            ) : (
              recentReservations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#4A3728]/10 bg-[#F5EFE6]/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#4A3728]">
                        {item.guestName} ({item.partySize})
                      </p>
                      <p className="text-xs text-[#2A2A2A]/75">
                        {item.reservationDate} • {item.preferredTimeSlot}
                      </p>
                    </div>
                    <Badge variant={getEnquiryBadgeVariant(item.status)}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card tone="warm">
          <CardHeader>
            <CardTitle className="text-xl text-[#4A3728]">
              Recent Contact Messages
            </CardTitle>
            <CardDescription>Latest general guest messages</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentContacts.length === 0 ? (
              <p className="text-sm text-[#2A2A2A]/70">No contact messages yet.</p>
            ) : (
              recentContacts.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-[#4A3728]/10 bg-[#F5EFE6]/70 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#4A3728]">
                        {item.senderName}
                      </p>
                      <p className="truncate text-xs text-[#2A2A2A]/75">
                        {item.subject}
                      </p>
                    </div>
                    <Badge variant={getEnquiryBadgeVariant(item.status)}>
                      {item.status}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
