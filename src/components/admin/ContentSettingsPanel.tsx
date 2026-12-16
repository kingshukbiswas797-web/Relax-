"use client";

import * as React from "react";
import type { AdminRole, SocialPlatform } from "@prisma/client";
import { Plus, Trash2 } from "lucide-react";
import { deleteSocialLinkAction, saveSettingsAction } from "@/app/admin/actions";
import type {
  AdminBusinessInfo,
  AdminSettingsSnapshot,
  AdminSocialLinkRow,
  OperationalFlagsConfig,
  OrderingConfig,
} from "@/components/admin/AdminTypes";
import type {
  BarSocialConfig,
  HeroContentConfig,
  HomepageSectionsConfig,
  OpeningHourEntry,
  SeoGlobalConfig,
} from "@/components/sections/public-types";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Select,
  Textarea,
  useToast,
} from "@/components/ui";

export interface ContentSettingsPanelProps {
  currentUserRole: AdminRole;
  settings: AdminSettingsSnapshot;
  onSettingsUpdated: (next: AdminSettingsSnapshot) => void;
}

type SettingsSubTab = "business" | "hours_social" | "homepage" | "admin_only";

const SOCIAL_PLATFORM_OPTIONS = [
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "YOUTUBE", label: "YouTube" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "GOOGLE_MAPS", label: "Google Maps" },
  { value: "TRIPADVISOR", label: "TripAdvisor" },
  { value: "OTHER", label: "Other" },
];

export function ContentSettingsPanel({
  currentUserRole,
  settings,
  onSettingsUpdated,
}: ContentSettingsPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [subTab, setSubTab] = React.useState<SettingsSubTab>("business");
  const [saving, setSaving] = React.useState(false);

  const [biz, setBiz] = React.useState<AdminBusinessInfo>(settings.businessInfo);
  const [hours, setHours] = React.useState<OpeningHourEntry[]>(
    settings.businessInfo.openingHours
  );
  const [socialLinks, setSocialLinks] = React.useState<AdminSocialLinkRow[]>(
    settings.socialLinks
  );
  const [hero, setHero] = React.useState<HeroContentConfig>(settings.heroContent);
  const [homepage, setHomepage] = React.useState<HomepageSectionsConfig>(
    settings.homepageSections
  );
  const [barConfig, setBarConfig] = React.useState<BarSocialConfig>(
    settings.barSocialConfig
  );
  const [barHighlightsText, setBarHighlightsText] = React.useState(
    settings.barSocialConfig.highlights.join(", ")
  );

  const [seo, setSeo] = React.useState<SeoGlobalConfig>(
    settings.seoGlobal ?? {
      siteTitle: "",
      titleTemplate: "%s | Relax, Tehatta",
      defaultDescription: "",
    }
  );
  const [ordering, setOrdering] = React.useState<OrderingConfig>(
    settings.orderingConfig ?? {
      onlineOrderingEnabled: false,
      onlinePaymentsEnabled: false,
      currency: "INR",
    }
  );
  const [opsFlags, setOpsFlags] = React.useState<OperationalFlagsConfig>(
    settings.operationalFlags ?? {
      enquiriesRequireManualConfirmation: true,
      allowOnlineTableConfirmation: false,
      allowOnlineRoomConfirmation: false,
    }
  );

  const syncFromSnapshot = (next: AdminSettingsSnapshot) => {
    setBiz(next.businessInfo);
    setHours(next.businessInfo.openingHours);
    setSocialLinks(next.socialLinks);
    setHero(next.heroContent);
    setHomepage(next.homepageSections);
    setBarConfig(next.barSocialConfig);
    setBarHighlightsText(next.barSocialConfig.highlights.join(", "));
    if (next.seoGlobal) setSeo(next.seoGlobal);
    if (next.orderingConfig) setOrdering(next.orderingConfig);
    if (next.operationalFlags) setOpsFlags(next.operationalFlags);
  };

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveSettingsAction({
        businessInfo: {
          businessName: biz.businessName,
          tagline: biz.tagline || null,
          shortIntro: biz.shortIntro || null,
          aboutStory: biz.aboutStory || null,
          addressLine: biz.addressLine || null,
          locality: biz.locality,
          district: biz.district,
          state: biz.state,
          country: biz.country,
          postalCode: biz.postalCode || null,
          primaryPhone: biz.primaryPhone || null,
          secondaryPhone: biz.secondaryPhone || null,
          whatsappNumber: biz.whatsappNumber || null,
          publicEmail: biz.publicEmail || null,
          googleMapsUrl: biz.googleMapsUrl || null,
          googleMapsEmbedUrl: biz.googleMapsEmbedUrl || null,
          checkInTime: biz.checkInTime || null,
          checkOutTime: biz.checkOutTime || null,
          barSocialSummary: biz.barSocialSummary || null,
          barSocialDisclaimer: biz.barSocialDisclaimer || null,
        },
      });
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Save failed",
          description: res.error.message,
        });
        return;
      }
      syncFromSnapshot(res.data);
      onSettingsUpdated(res.data);
      pushToast({ tone: "success", title: "Business details saved" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHoursAndSocial = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedHours = hours
        .filter((h) => h.label.trim() && h.hours.trim())
        .map((h) => ({
          label: h.label.trim(),
          hours: h.hours.trim(),
          isClosed: Boolean(h.isClosed),
        }));

      const cleanedSocial = socialLinks
        .filter((s) => s.label.trim())
        .map((s, idx) => ({
          ...(s.id.startsWith("new-") ? {} : { id: s.id }),
          platform: s.platform,
          label: s.label.trim(),
          url: s.url?.trim() || null,
          handle: s.handle?.trim() || null,
          isActive: Boolean(s.isActive && s.url?.trim()),
          displayOrder: Number(s.displayOrder) || idx + 1,
        }));

      const res = await saveSettingsAction({
        businessInfo: { openingHours: cleanedHours },
        socialLinks: cleanedSocial,
      });
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Save failed",
          description: res.error.message,
        });
        return;
      }
      syncFromSnapshot(res.data);
      onSettingsUpdated(res.data);
      pushToast({ tone: "success", title: "Opening hours & social links saved" });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSocialLink = async (link: AdminSocialLinkRow) => {
    if (link.id.startsWith("new-")) {
      setSocialLinks((prev) => prev.filter((item) => item.id !== link.id));
      return;
    }
    const res = await deleteSocialLinkAction(link.id);
    if (!res.ok) {
      pushToast({
        tone: "error",
        title: "Could not remove link",
        description: res.error.message,
      });
      return;
    }
    setSocialLinks((prev) => prev.filter((item) => item.id !== link.id));
    pushToast({ tone: "success", title: "Social link removed" });
  };

  const handleSaveHomepageAndBar = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await saveSettingsAction({
        websiteSettings: [
          { key: "hero_content", value: hero },
          { key: "homepage_sections", value: homepage },
          {
            key: "bar_social_config",
            value: {
              ...barConfig,
              highlights: barHighlightsText
                .split(",")
                .map((h) => h.trim())
                .filter(Boolean),
              note: barConfig.note?.trim() || null,
            },
          },
        ],
      });
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Save failed",
          description: res.error.message,
        });
        return;
      }
      syncFromSnapshot(res.data);
      onSettingsUpdated(res.data);
      pushToast({ tone: "success", title: "Homepage & lounge copy saved" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAdminOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) return;
    setSaving(true);
    try {
      const res = await saveSettingsAction({
        websiteSettings: [
          { key: "seo_global", value: seo },
          { key: "ordering_config", value: ordering },
          { key: "operational_flags", value: opsFlags },
        ],
      });
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Save failed",
          description: res.error.message,
        });
        return;
      }
      syncFromSnapshot(res.data);
      onSettingsUpdated(res.data);
      pushToast({ tone: "success", title: "Administrator configuration saved" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="space-y-4">
          <div>
            <CardTitle className="text-2xl text-[#4A3728]">
              Business Details, Hours &amp; Website Settings
            </CardTitle>
            <CardDescription>
              Keep phone numbers, WhatsApp, maps, opening hours, social links, and
              page copy authentic. Leave any unconfirmed detail blank rather than
              entering placeholders.
            </CardDescription>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={subTab === "business" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("business")}
            >
              Business &amp; Contact
            </Button>
            <Button
              variant={subTab === "hours_social" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("hours_social")}
            >
              Opening Hours &amp; Social Links
            </Button>
            <Button
              variant={subTab === "homepage" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("homepage")}
            >
              Homepage &amp; Bar/Social Copy
            </Button>
            {isAdmin ? (
              <Button
                variant={subTab === "admin_only" ? "secondary" : "outline"}
                size="sm"
                onClick={() => setSubTab("admin_only")}
              >
                Admin SEO &amp; Operations
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent>
          {subTab === "business" ? (
            <form onSubmit={handleSaveBusiness} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Business Name"
                  required
                  value={biz.businessName}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, businessName: e.target.value }))
                  }
                />
                <Input
                  label="Tagline"
                  value={biz.tagline ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, tagline: e.target.value }))
                  }
                />
              </div>

              <Textarea
                label="Short Introduction"
                rows={3}
                value={biz.shortIntro ?? ""}
                onChange={(e) =>
                  setBiz((prev) => ({ ...prev, shortIntro: e.target.value }))
                }
              />

              <Textarea
                label="About Relax Story"
                rows={4}
                value={biz.aboutStory ?? ""}
                onChange={(e) =>
                  setBiz((prev) => ({ ...prev, aboutStory: e.target.value }))
                }
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Input
                  label="Street / Address Line"
                  placeholder="Optional"
                  value={biz.addressLine ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, addressLine: e.target.value }))
                  }
                />
                <Input
                  label="Locality"
                  required
                  value={biz.locality}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, locality: e.target.value }))
                  }
                />
                <Input
                  label="District"
                  required
                  value={biz.district}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, district: e.target.value }))
                  }
                />
                <Input
                  label="State"
                  required
                  value={biz.state}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, state: e.target.value }))
                  }
                />
                <Input
                  label="Country"
                  required
                  value={biz.country}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, country: e.target.value }))
                  }
                />
                <Input
                  label="Postal Code"
                  value={biz.postalCode ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, postalCode: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Primary Phone"
                  placeholder="Optional"
                  value={biz.primaryPhone ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, primaryPhone: e.target.value }))
                  }
                />
                <Input
                  label="Secondary Phone"
                  placeholder="Optional"
                  value={biz.secondaryPhone ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, secondaryPhone: e.target.value }))
                  }
                />
                <Input
                  label="WhatsApp Number"
                  placeholder="Optional"
                  value={biz.whatsappNumber ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, whatsappNumber: e.target.value }))
                  }
                />
                <Input
                  label="Public Email"
                  type="email"
                  placeholder="Optional"
                  value={biz.publicEmail ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, publicEmail: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Google Maps Share URL"
                  placeholder="https://maps.google.com/..."
                  value={biz.googleMapsUrl ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, googleMapsUrl: e.target.value }))
                  }
                />
                <Input
                  label="Google Maps Embed URL"
                  placeholder="https://www.google.com/maps/embed?..."
                  value={biz.googleMapsEmbedUrl ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({
                      ...prev,
                      googleMapsEmbedUrl: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Room Check-In Time"
                  placeholder="Optional (e.g. 12:00 PM)"
                  value={biz.checkInTime ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, checkInTime: e.target.value }))
                  }
                />
                <Input
                  label="Room Check-Out Time"
                  placeholder="Optional (e.g. 11:00 AM)"
                  value={biz.checkOutTime ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({ ...prev, checkOutTime: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Textarea
                  label="Bar & Social Lounge Summary"
                  rows={3}
                  value={biz.barSocialSummary ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({
                      ...prev,
                      barSocialSummary: e.target.value,
                    }))
                  }
                />
                <Textarea
                  label="Bar & Social Lounge Note / Disclaimer"
                  rows={3}
                  value={biz.barSocialDisclaimer ?? ""}
                  onChange={(e) =>
                    setBiz((prev) => ({
                      ...prev,
                      barSocialDisclaimer: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" loading={saving}>
                  Save Business Details
                </Button>
              </div>
            </form>
          ) : null}

          {subTab === "hours_social" ? (
            <form onSubmit={handleSaveHoursAndSocial} className="space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      Opening Hours
                    </h3>
                    <p className="text-xs text-[#2A2A2A]/75">
                      Leave empty if hours are confirmed directly by phone/enquiry.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                    onClick={() =>
                      setHours((prev) => [
                        ...prev,
                        { label: "Daily", hours: "11:00 AM – 10:30 PM", isClosed: false },
                      ])
                    }
                  >
                    Add Hours Row
                  </Button>
                </div>

                {hours.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[#4A3728]/25 bg-[#F5EFE6]/60 p-4 text-sm text-[#2A2A2A]/75">
                    No opening hours rows configured. Public footer displays an
                    honest CMS notice.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {hours.map((entry, idx) => (
                      <div
                        key={idx}
                        className="grid gap-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/60 p-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end"
                      >
                        <Input
                          label="Day / Label"
                          value={entry.label}
                          onChange={(e) =>
                            setHours((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, label: e.target.value } : row
                              )
                            )
                          }
                        />
                        <Input
                          label="Timing"
                          value={entry.hours}
                          onChange={(e) =>
                            setHours((prev) =>
                              prev.map((row, i) =>
                                i === idx ? { ...row, hours: e.target.value } : row
                              )
                            )
                          }
                        />
                        <label className="flex min-h-[44px] items-center gap-2 px-2 text-sm text-[#4A3728]">
                          <input
                            type="checkbox"
                            checked={entry.isClosed}
                            onChange={(e) =>
                              setHours((prev) =>
                                prev.map((row, i) =>
                                  i === idx
                                    ? { ...row, isClosed: e.target.checked }
                                    : row
                                )
                              )
                            }
                            className="h-4 w-4 accent-[#A44A3F]"
                          />
                          <span>Closed</span>
                        </label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setHours((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove hours row"
                        >
                          <Trash2 className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t border-[#4A3728]/12 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                      Social &amp; Directory Links
                    </h3>
                    <p className="text-xs text-[#2A2A2A]/75">
                      Links only appear publicly when marked active and given a
                      valid URL.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                    onClick={() =>
                      setSocialLinks((prev) => [
                        ...prev,
                        {
                          id: `new-${Date.now()}`,
                          platform: "INSTAGRAM",
                          label: "Instagram",
                          url: "",
                          handle: "",
                          isActive: false,
                          displayOrder: prev.length + 1,
                        },
                      ])
                    }
                  >
                    Add Social Link
                  </Button>
                </div>

                <div className="space-y-3">
                  {socialLinks.map((link, idx) => (
                    <div
                      key={link.id}
                      className="grid gap-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/60 p-3 lg:grid-cols-[150px_140px_1fr_auto_auto] lg:items-end"
                    >
                      <Select
                        label="Platform"
                        value={link.platform}
                        options={SOCIAL_PLATFORM_OPTIONS}
                        onChange={(e) =>
                          setSocialLinks((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    platform: e.target.value as SocialPlatform,
                                  }
                                : row
                            )
                          )
                        }
                      />
                      <Input
                        label="Label"
                        value={link.label}
                        onChange={(e) =>
                          setSocialLinks((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, label: e.target.value } : row
                            )
                          )
                        }
                      />
                      <Input
                        label="URL"
                        placeholder="https://..."
                        value={link.url ?? ""}
                        onChange={(e) =>
                          setSocialLinks((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, url: e.target.value } : row
                            )
                          )
                        }
                      />
                      <label className="flex min-h-[44px] items-center gap-2 px-2 text-sm text-[#4A3728]">
                        <input
                          type="checkbox"
                          checked={link.isActive}
                          onChange={(e) =>
                            setSocialLinks((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, isActive: e.target.checked }
                                  : row
                              )
                            )
                          }
                          className="h-4 w-4 accent-[#A44A3F]"
                        />
                        <span>Active</span>
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveSocialLink(link)}
                        aria-label={`Remove ${link.label}`}
                      >
                        <Trash2 className="h-4 w-4 text-[#A44A3F]" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" loading={saving}>
                  Save Hours &amp; Social Links
                </Button>
              </div>
            </form>
          ) : null}

          {subTab === "homepage" ? (
            <form onSubmit={handleSaveHomepageAndBar} className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Homepage Hero Copy
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Eyebrow"
                    required
                    value={hero.eyebrow}
                    onChange={(e) =>
                      setHero((prev) => ({ ...prev, eyebrow: e.target.value }))
                    }
                  />
                  <Input
                    label="Headline"
                    required
                    value={hero.headline}
                    onChange={(e) =>
                      setHero((prev) => ({ ...prev, headline: e.target.value }))
                    }
                  />
                </div>
                <Textarea
                  label="Subheadline"
                  rows={2}
                  required
                  value={hero.subheadline}
                  onChange={(e) =>
                    setHero((prev) => ({ ...prev, subheadline: e.target.value }))
                  }
                />
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Input
                    label="Primary CTA Label"
                    required
                    value={hero.primaryCtaLabel}
                    onChange={(e) =>
                      setHero((prev) => ({
                        ...prev,
                        primaryCtaLabel: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Primary CTA Path"
                    required
                    value={hero.primaryCtaHref}
                    onChange={(e) =>
                      setHero((prev) => ({
                        ...prev,
                        primaryCtaHref: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Secondary CTA Label"
                    required
                    value={hero.secondaryCtaLabel}
                    onChange={(e) =>
                      setHero((prev) => ({
                        ...prev,
                        secondaryCtaLabel: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Secondary CTA Path"
                    required
                    value={hero.secondaryCtaHref}
                    onChange={(e) =>
                      setHero((prev) => ({
                        ...prev,
                        secondaryCtaHref: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-4 border-t border-[#4A3728]/12 pt-5">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Homepage Sections
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Biryani Spotlight Title"
                    required
                    value={homepage.biryaniSpotlightTitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        biryaniSpotlightTitle: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Biryani Spotlight Subtitle"
                    required
                    value={homepage.biryaniSpotlightSubtitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        biryaniSpotlightSubtitle: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Dining Section Title"
                    required
                    value={homepage.diningSectionTitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        diningSectionTitle: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Dining Section Subtitle"
                    required
                    value={homepage.diningSectionSubtitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        diningSectionSubtitle: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Rooms Section Title"
                    required
                    value={homepage.roomsSectionTitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        roomsSectionTitle: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Rooms Section Subtitle"
                    required
                    value={homepage.roomsSectionSubtitle}
                    onChange={(e) =>
                      setHomepage((prev) => ({
                        ...prev,
                        roomsSectionSubtitle: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="flex flex-wrap gap-6 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4">
                  <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={homepage.showPromotionsStrip}
                      onChange={(e) =>
                        setHomepage((prev) => ({
                          ...prev,
                          showPromotionsStrip: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#A44A3F]"
                    />
                    <span>Show Active Promotions Strip on Home</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={homepage.showReviewsSection}
                      onChange={(e) =>
                        setHomepage((prev) => ({
                          ...prev,
                          showReviewsSection: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#A44A3F]"
                    />
                    <span>Show Approved Reviews Section on Home</span>
                  </label>
                </div>
              </div>

              <div className="space-y-4 border-t border-[#4A3728]/12 pt-5">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Bar &amp; Social Space Copy
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Headline"
                    required
                    value={barConfig.headline}
                    onChange={(e) =>
                      setBarConfig((prev) => ({
                        ...prev,
                        headline: e.target.value,
                      }))
                    }
                  />
                  <Input
                    label="Subheading"
                    required
                    value={barConfig.subheading}
                    onChange={(e) =>
                      setBarConfig((prev) => ({
                        ...prev,
                        subheading: e.target.value,
                      }))
                    }
                  />
                </div>
                <Textarea
                  label="Lounge Overview"
                  rows={3}
                  required
                  value={barConfig.overview}
                  onChange={(e) =>
                    setBarConfig((prev) => ({ ...prev, overview: e.target.value }))
                  }
                />
                <Input
                  label="Highlights (comma-separated)"
                  value={barHighlightsText}
                  onChange={(e) => setBarHighlightsText(e.target.value)}
                />
                <Textarea
                  label="Transparency Note"
                  rows={2}
                  value={barConfig.note ?? ""}
                  onChange={(e) =>
                    setBarConfig((prev) => ({ ...prev, note: e.target.value }))
                  }
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" loading={saving}>
                  Save Homepage &amp; Lounge Copy
                </Button>
              </div>
            </form>
          ) : null}

          {subTab === "admin_only" && isAdmin ? (
            <form onSubmit={handleSaveAdminOnly} className="space-y-6">
              <div className="flex items-center gap-2">
                <Badge variant="rust">ADMIN ONLY</Badge>
                <span className="text-xs text-[#2A2A2A]/75">
                  Protected global SEO, ordering readiness, and confirmation
                  guardrails.
                </span>
              </div>

              <div className="space-y-4">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Global SEO Metadata
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input
                    label="Default Site Title"
                    required
                    value={seo.siteTitle}
                    onChange={(e) =>
                      setSeo((prev) => ({ ...prev, siteTitle: e.target.value }))
                    }
                  />
                  <Input
                    label="Title Template"
                    required
                    value={seo.titleTemplate}
                    onChange={(e) =>
                      setSeo((prev) => ({
                        ...prev,
                        titleTemplate: e.target.value,
                      }))
                    }
                  />
                </div>
                <Textarea
                  label="Default Meta Description"
                  rows={3}
                  required
                  value={seo.defaultDescription}
                  onChange={(e) =>
                    setSeo((prev) => ({
                      ...prev,
                      defaultDescription: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-3 border-t border-[#4A3728]/12 pt-5">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Future Ordering &amp; Payment Readiness Flags
                </h3>
                <div className="flex flex-wrap gap-6 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4">
                  <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={ordering.onlineOrderingEnabled}
                      onChange={(e) =>
                        setOrdering((prev) => ({
                          ...prev,
                          onlineOrderingEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#A44A3F]"
                    />
                    <span>Online Ordering Enabled (Schema Hook)</span>
                  </label>
                  <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={ordering.onlinePaymentsEnabled}
                      onChange={(e) =>
                        setOrdering((prev) => ({
                          ...prev,
                          onlinePaymentsEnabled: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#A44A3F]"
                    />
                    <span>Online Payments Enabled (Schema Hook)</span>
                  </label>
                </div>
              </div>

              <div className="space-y-3 border-t border-[#4A3728]/12 pt-5">
                <h3 className="font-serif text-xl font-semibold text-[#4A3728]">
                  Operational Guardrails
                </h3>
                <div className="flex flex-wrap gap-6 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4">
                  <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
                    <input
                      type="checkbox"
                      checked={opsFlags.enquiriesRequireManualConfirmation}
                      onChange={(e) =>
                        setOpsFlags((prev) => ({
                          ...prev,
                          enquiriesRequireManualConfirmation: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 accent-[#A44A3F]"
                    />
                    <span>Require Manual Staff Confirmation for All Enquiries</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary" size="lg" loading={saving}>
                  Save Administrator Settings
                </Button>
              </div>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
