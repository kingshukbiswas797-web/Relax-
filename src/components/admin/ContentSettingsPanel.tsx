"use client";

import * as React from "react";
import { Globe, Image as ImageIcon, Lock, Plus, Save, Share2, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Textarea,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch, formatEnumLabel } from "./adminApi";
import type {
  AdminRole,
  AdminTabKey,
  SettingsPayloadDTO,
  SocialPlatform,
} from "./AdminTypes";

const SOCIAL_PLATFORMS: SocialPlatform[] = [
  "INSTAGRAM",
  "FACEBOOK",
  "WHATSAPP",
  "GOOGLE_MAPS",
  "YOUTUBE",
  "X",
  "WEBSITE",
];

interface SocialLinkDraft {
  id?: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  isActive: boolean;
  displayOrder: number;
  _delete?: boolean;
}

export interface ContentSettingsPanelProps {
  role: AdminRole;
  onNavigateTab: (tab: AdminTabKey) => void;
}

export function ContentSettingsPanel({
  role,
  onNavigateTab,
}: ContentSettingsPanelProps) {
  const { showToast } = useToast();
  const isAdmin = role === "ADMIN";

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Staff + Admin editable: homepage.sections & bar_social.content
  const [homepageDraft, setHomepageDraft] = React.useState({
    heroTitle: "",
    heroSubtitle: "",
    biryaniSpotlightTitle: "",
    biryaniSpotlightSubtitle: "",
    diningSectionTitle: "",
    diningSectionSubtitle: "",
    roomsSectionTitle: "",
    roomsSectionSubtitle: "",
  });

  const [barDraft, setBarDraft] = React.useState({
    headline: "",
    description: "",
    highlightsText: "",
    timingsNote: "",
  });

  // Admin-only: BusinessInformation, SocialLinks, seo.defaults
  const [businessDraft, setBusinessDraft] = React.useState({
    name: "Relax",
    tagline: "",
    storySummary: "",
    addressLine: "",
    locality: "Tehatta",
    district: "Nadia",
    state: "West Bengal",
    country: "India",
    postalCode: "",
    phonePrimary: "",
    phoneSecondary: "",
    whatsappNumber: "",
    emailPublic: "",
    openingHoursSummary: "",
    googleMapsUrl: "",
    googleMapsEmbedUrl: "",
    hasBarSpace: true,
    barNote: "",
  });

  const [socialDrafts, setSocialDrafts] = React.useState<SocialLinkDraft[]>([]);
  const [deletedSocialIds, setDeletedSocialIds] = React.useState<
    Array<{ id: string; platform: SocialPlatform; label: string; url: string }>
  >([]);

  const [seoDraft, setSeoDraft] = React.useState({
    siteName: "",
    defaultDescription: "",
  });

  const [savingStaffContent, setSavingStaffContent] = React.useState(false);
  const [savingAdminSettings, setSavingAdminSettings] = React.useState(false);
  const [adminFormError, setAdminFormError] = React.useState<string | null>(null);

  const applySettingsPayload = React.useCallback((payload: SettingsPayloadDTO) => {
    const { businessInfo, socialLinks, websiteSettings } = payload;

    const findJson = (key: string): Record<string, unknown> => {
      const entry = websiteSettings.find((s) => s.key === key);
      if (
        entry?.valueJson &&
        typeof entry.valueJson === "object" &&
        !Array.isArray(entry.valueJson)
      ) {
        return entry.valueJson as Record<string, unknown>;
      }
      return {};
    };

    const hp = findJson("homepage.sections");
    setHomepageDraft({
      heroTitle: String(hp.heroTitle ?? ""),
      heroSubtitle: String(hp.heroSubtitle ?? ""),
      biryaniSpotlightTitle: String(hp.biryaniSpotlightTitle ?? ""),
      biryaniSpotlightSubtitle: String(hp.biryaniSpotlightSubtitle ?? ""),
      diningSectionTitle: String(hp.diningSectionTitle ?? ""),
      diningSectionSubtitle: String(hp.diningSectionSubtitle ?? ""),
      roomsSectionTitle: String(hp.roomsSectionTitle ?? ""),
      roomsSectionSubtitle: String(hp.roomsSectionSubtitle ?? ""),
    });

    const bar = findJson("bar_social.content");
    const highlights = Array.isArray(bar.highlights)
      ? bar.highlights.map((h) => String(h)).join("\n")
      : "";
    setBarDraft({
      headline: String(bar.headline ?? ""),
      description: String(bar.description ?? ""),
      highlightsText: highlights,
      timingsNote: String(bar.timingsNote ?? ""),
    });

    const seo = findJson("seo.defaults");
    setSeoDraft({
      siteName: String(seo.siteName ?? ""),
      defaultDescription: String(seo.defaultDescription ?? ""),
    });

    if (businessInfo) {
      setBusinessDraft({
        name: businessInfo.name ?? "Relax",
        tagline: businessInfo.tagline ?? "",
        storySummary: businessInfo.storySummary ?? "",
        addressLine: businessInfo.addressLine ?? "",
        locality: businessInfo.locality ?? "Tehatta",
        district: businessInfo.district ?? "Nadia",
        state: businessInfo.state ?? "West Bengal",
        country: businessInfo.country ?? "India",
        postalCode: businessInfo.postalCode ?? "",
        phonePrimary: businessInfo.phonePrimary ?? "",
        phoneSecondary: businessInfo.phoneSecondary ?? "",
        whatsappNumber: businessInfo.whatsappNumber ?? "",
        emailPublic: businessInfo.emailPublic ?? "",
        openingHoursSummary: businessInfo.openingHoursSummary ?? "",
        googleMapsUrl: businessInfo.googleMapsUrl ?? "",
        googleMapsEmbedUrl: businessInfo.googleMapsEmbedUrl ?? "",
        hasBarSpace: businessInfo.hasBarSpace,
        barNote: businessInfo.barNote ?? "",
      });
    }

    setSocialDrafts(
      socialLinks.map((s) => ({
        id: s.id,
        platform: s.platform,
        label: s.label,
        url: s.url,
        isActive: s.isActive,
        displayOrder: s.displayOrder,
      }))
    );
    setDeletedSocialIds([]);
  }, []);

  const loadSettings = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminFetch<SettingsPayloadDTO>(
        "/api/settings?includeInactive=true"
      );
      applySettingsPayload(res.data);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load settings."
      );
    } finally {
      setLoading(false);
    }
  }, [applySettingsPayload]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await adminFetch<SettingsPayloadDTO>(
          "/api/settings?includeInactive=true"
        );
        if (!active) return;
        applySettingsPayload(res.data);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load settings."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applySettingsPayload]);

  async function handleSaveStaffContent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingStaffContent(true);

    const highlights = barDraft.highlightsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      await adminFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          websiteSettings: [
            {
              key: "homepage.sections",
              category: "content",
              valueJson: homepageDraft,
              isPublic: true,
            },
            {
              key: "bar_social.content",
              category: "content",
              valueJson: {
                headline: barDraft.headline.trim(),
                description: barDraft.description.trim(),
                highlights,
                timingsNote: barDraft.timingsNote.trim(),
              },
              isPublic: true,
            },
          ],
        }),
      });
      showToast({
        title: "Editorial content saved",
        description: "Homepage sections and Bar & Social copy updated.",
        variant: "success",
      });
    } catch (err) {
      showToast({
        title: "Failed to save content",
        description: err instanceof AdminApiError ? err.message : "Save failed.",
        variant: "error",
      });
    } finally {
      setSavingStaffContent(false);
    }
  }

  async function handleSaveAdminSettings(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isAdmin) return;
    setAdminFormError(null);
    setSavingAdminSettings(true);

    const socialPayload = [
      ...socialDrafts.map((s, idx) => ({
        ...(s.id ? { id: s.id } : {}),
        platform: s.platform,
        label: s.label.trim(),
        url: s.url.trim(),
        isActive: s.isActive,
        displayOrder: Number(s.displayOrder) || idx + 1,
      })),
      ...deletedSocialIds.map((d) => ({
        id: d.id,
        platform: d.platform,
        label: d.label,
        url: d.url,
        _delete: true,
      })),
    ];

    try {
      await adminFetch("/api/settings", {
        method: "PATCH",
        body: JSON.stringify({
          businessInfo: {
            name: businessDraft.name.trim(),
            tagline: businessDraft.tagline.trim(),
            storySummary: businessDraft.storySummary.trim(),
            addressLine: businessDraft.addressLine.trim(),
            locality: businessDraft.locality.trim(),
            district: businessDraft.district.trim(),
            state: businessDraft.state.trim(),
            country: businessDraft.country.trim(),
            postalCode: businessDraft.postalCode.trim() || null,
            phonePrimary: businessDraft.phonePrimary.trim() || null,
            phoneSecondary: businessDraft.phoneSecondary.trim() || null,
            whatsappNumber: businessDraft.whatsappNumber.trim() || null,
            emailPublic: businessDraft.emailPublic.trim() || null,
            openingHoursSummary: businessDraft.openingHoursSummary.trim() || null,
            googleMapsUrl: businessDraft.googleMapsUrl.trim() || null,
            googleMapsEmbedUrl: businessDraft.googleMapsEmbedUrl.trim() || null,
            hasBarSpace: businessDraft.hasBarSpace,
            barNote: businessDraft.barNote.trim() || null,
          },
          ...(socialPayload.length > 0 ? { socialLinks: socialPayload } : {}),
          websiteSettings: [
            {
              key: "seo.defaults",
              category: "seo",
              valueJson: {
                siteName: seoDraft.siteName.trim(),
                defaultDescription: seoDraft.defaultDescription.trim(),
              },
              isPublic: true,
            },
          ],
        }),
      });
      showToast({
        title: "Business & SEO settings saved",
        variant: "success",
      });
      await loadSettings();
    } catch (err) {
      setAdminFormError(
        err instanceof AdminApiError ? err.message : "Failed to save settings."
      );
    } finally {
      setSavingAdminSettings(false);
    }
  }

  function addSocialRow() {
    setSocialDrafts((prev) => [
      ...prev,
      {
        platform: "INSTAGRAM",
        label: "",
        url: "",
        isActive: true,
        displayOrder: prev.length + 1,
      },
    ]);
  }

  function removeSocialRow(index: number) {
    const target = socialDrafts[index];
    if (target?.id) {
      setDeletedSocialIds((prev) => [
        ...prev,
        {
          id: target.id!,
          platform: target.platform,
          label: target.label || "Removed link",
          url: target.url || "https://example.com",
        },
      ]);
    }
    setSocialDrafts((prev) => prev.filter((_, i) => i !== index));
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        description={error}
        action={
          <Button variant="outline" onClick={() => void loadSettings()}>
            Retry
          </Button>
        }
      />
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Website Content &amp; Business Settings
          </h2>
          <p className="text-sm text-[#5C534B]">
            Update homepage editorial copy, Bar &amp; Social descriptions, and global business contact details.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onNavigateTab("gallery")}
        >
          <ImageIcon className="h-4 w-4" aria-hidden="true" />
          Manage 11 Image Slots
        </Button>
      </div>

      {/* Staff + Admin Editable Section */}
      <form onSubmit={handleSaveStaffContent} className="space-y-6">
        <Card elevated>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">
                Homepage Editorial Sections
              </CardTitle>
              <Badge variant="sage">STAFF &amp; ADMIN</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Hero Headline"
                value={homepageDraft.heroTitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({ ...d, heroTitle: e.target.value }))
                }
              />
              <Input
                label="Hero Subtitle"
                value={homepageDraft.heroSubtitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({ ...d, heroSubtitle: e.target.value }))
                }
              />
              <Input
                label="Biryani Spotlight Title"
                value={homepageDraft.biryaniSpotlightTitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    biryaniSpotlightTitle: e.target.value,
                  }))
                }
              />
              <Input
                label="Biryani Spotlight Subtitle"
                value={homepageDraft.biryaniSpotlightSubtitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    biryaniSpotlightSubtitle: e.target.value,
                  }))
                }
              />
              <Input
                label="Dining Section Title"
                value={homepageDraft.diningSectionTitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    diningSectionTitle: e.target.value,
                  }))
                }
              />
              <Input
                label="Dining Section Subtitle"
                value={homepageDraft.diningSectionSubtitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    diningSectionSubtitle: e.target.value,
                  }))
                }
              />
              <Input
                label="Rooms Section Title"
                value={homepageDraft.roomsSectionTitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    roomsSectionTitle: e.target.value,
                  }))
                }
              />
              <Input
                label="Rooms Section Subtitle"
                value={homepageDraft.roomsSectionSubtitle}
                onChange={(e) =>
                  setHomepageDraft((d) => ({
                    ...d,
                    roomsSectionSubtitle: e.target.value,
                  }))
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card elevated>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="text-xl">
                Bar &amp; Social Space Content
              </CardTitle>
              <Badge variant="sage">STAFF &amp; ADMIN</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              label="Page Headline"
              value={barDraft.headline}
              onChange={(e) =>
                setBarDraft((d) => ({ ...d, headline: e.target.value }))
              }
            />
            <Textarea
              label="Description"
              rows={3}
              value={barDraft.description}
              onChange={(e) =>
                setBarDraft((d) => ({ ...d, description: e.target.value }))
              }
            />
            <Textarea
              label="Space Highlights (one per line)"
              rows={3}
              value={barDraft.highlightsText}
              onChange={(e) =>
                setBarDraft((d) => ({ ...d, highlightsText: e.target.value }))
              }
            />
            <Input
              label="Timings / Offerings Note"
              value={barDraft.timingsNote}
              onChange={(e) =>
                setBarDraft((d) => ({ ...d, timingsNote: e.target.value }))
              }
            />

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                variant="primary"
                isLoading={savingStaffContent}
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Save Editorial Content
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* ADMIN-ONLY Section */}
      {!isAdmin ? (
        <Card className="border-[#D5C8B6] bg-[#FAF6F0]">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-xl">
                <Lock className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
                Business Info, Social Links &amp; Global SEO
              </CardTitle>
              <Badge variant="mocha">ADMIN ONLY</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-[#5C534B]">
              You are signed in with a <strong>STAFF</strong> account. Editing core business contact details, Google Maps coordinates, social links, and SEO defaults requires an <strong>ADMIN</strong> account.
            </p>
          </CardContent>
        </Card>
      ) : (
        <form onSubmit={handleSaveAdminSettings} className="space-y-6">
          {adminFormError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {adminFormError}
            </p>
          )}

          <Card elevated>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Globe className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
                  Business Information
                </CardTitle>
                <Badge variant="mocha">ADMIN ONLY</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Property Name"
                  required
                  value={businessDraft.name}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, name: e.target.value }))
                  }
                />
                <Input
                  label="Tagline"
                  required
                  value={businessDraft.tagline}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, tagline: e.target.value }))
                  }
                />
              </div>

              <Textarea
                label="About / Story Summary"
                required
                rows={3}
                value={businessDraft.storySummary}
                onChange={(e) =>
                  setBusinessDraft((b) => ({ ...b, storySummary: e.target.value }))
                }
              />

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <Input
                  label="Address Line"
                  required
                  value={businessDraft.addressLine}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, addressLine: e.target.value }))
                  }
                />
                <Input
                  label="Locality"
                  required
                  value={businessDraft.locality}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, locality: e.target.value }))
                  }
                />
                <Input
                  label="District"
                  required
                  value={businessDraft.district}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, district: e.target.value }))
                  }
                />
                <Input
                  label="State"
                  required
                  value={businessDraft.state}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, state: e.target.value }))
                  }
                />
                <Input
                  label="Country"
                  required
                  value={businessDraft.country}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, country: e.target.value }))
                  }
                />
                <Input
                  label="Postal Code (optional)"
                  value={businessDraft.postalCode}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, postalCode: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Input
                  label="Primary Phone (optional)"
                  placeholder="+91..."
                  value={businessDraft.phonePrimary}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, phonePrimary: e.target.value }))
                  }
                />
                <Input
                  label="Secondary Phone (optional)"
                  value={businessDraft.phoneSecondary}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({
                      ...b,
                      phoneSecondary: e.target.value,
                    }))
                  }
                />
                <Input
                  label="WhatsApp Number (optional)"
                  placeholder="+91..."
                  value={businessDraft.whatsappNumber}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({
                      ...b,
                      whatsappNumber: e.target.value,
                    }))
                  }
                />
                <Input
                  type="email"
                  label="Public Email (optional)"
                  value={businessDraft.emailPublic}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({ ...b, emailPublic: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <Input
                  label="Opening Hours Summary (optional)"
                  placeholder="e.g. Daily 11:00 AM - 10:30 PM"
                  value={businessDraft.openingHoursSummary}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({
                      ...b,
                      openingHoursSummary: e.target.value,
                    }))
                  }
                />
                <Input
                  label="Google Maps Link (optional)"
                  value={businessDraft.googleMapsUrl}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({
                      ...b,
                      googleMapsUrl: e.target.value,
                    }))
                  }
                />
              </div>

              <Input
                label="Google Maps Embed URL (optional)"
                value={businessDraft.googleMapsEmbedUrl}
                onChange={(e) =>
                  setBusinessDraft((b) => ({
                    ...b,
                    googleMapsEmbedUrl: e.target.value,
                  }))
                }
              />

              <Textarea
                label="Bar & Social Note (optional)"
                rows={2}
                value={businessDraft.barNote}
                onChange={(e) =>
                  setBusinessDraft((b) => ({ ...b, barNote: e.target.value }))
                }
              />

              <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={businessDraft.hasBarSpace}
                  onChange={(e) =>
                    setBusinessDraft((b) => ({
                      ...b,
                      hasBarSpace: e.target.checked,
                    }))
                  }
                  className="h-4 w-4 accent-[#A44A3F]"
                />
                Show Bar &amp; Social Space features
              </label>
            </CardContent>
          </Card>

          <Card elevated>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-xl">
                  <Share2 className="h-5 w-5 text-[#A44A3F]" aria-hidden="true" />
                  Social &amp; Map Links
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="mocha">ADMIN ONLY</Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addSocialRow}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Link
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {socialDrafts.length === 0 ? (
                <p className="text-sm text-[#5C534B]">
                  No social links configured yet. Click &ldquo;Add Link&rdquo; to add verified profiles.
                </p>
              ) : (
                socialDrafts.map((link, idx) => (
                  <div
                    key={link.id ?? `new-${idx}`}
                    className="grid gap-3 rounded-lg border border-[#E6DDD0] bg-[#F5EFE6]/50 p-3.5 md:grid-cols-[160px_1fr_1.4fr_auto]"
                  >
                    <Select
                      label="Platform"
                      value={link.platform}
                      onChange={(e) =>
                        setSocialDrafts((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, platform: e.target.value as SocialPlatform }
                              : row
                          )
                        )
                      }
                      options={SOCIAL_PLATFORMS.map((p) => ({
                        value: p,
                        label: formatEnumLabel(p),
                      }))}
                    />
                    <Input
                      label="Label"
                      required
                      value={link.label}
                      onChange={(e) =>
                        setSocialDrafts((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, label: e.target.value } : row
                          )
                        )
                      }
                    />
                    <Input
                      label="URL"
                      required
                      value={link.url}
                      onChange={(e) =>
                        setSocialDrafts((prev) =>
                          prev.map((row, i) =>
                            i === idx ? { ...row, url: e.target.value } : row
                          )
                        )
                      }
                    />
                    <div className="flex items-end justify-between gap-2">
                      <label className="inline-flex min-h-[44px] items-center gap-1.5 text-xs text-[#2A2A2A] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={link.isActive}
                          onChange={(e) =>
                            setSocialDrafts((prev) =>
                              prev.map((row, i) =>
                                i === idx
                                  ? { ...row, isActive: e.target.checked }
                                  : row
                              )
                            )
                          }
                          className="h-4 w-4 accent-[#A44A3F]"
                        />
                        Active
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label="Remove social link"
                        onClick={() => removeSocialRow(idx)}
                        className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card elevated>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-xl">Global SEO Defaults</CardTitle>
                <Badge variant="mocha">ADMIN ONLY</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Site Title / Name"
                value={seoDraft.siteName}
                onChange={(e) =>
                  setSeoDraft((s) => ({ ...s, siteName: e.target.value }))
                }
              />
              <Textarea
                label="Default Meta Description"
                rows={2}
                value={seoDraft.defaultDescription}
                onChange={(e) =>
                  setSeoDraft((s) => ({
                    ...s,
                    defaultDescription: e.target.value,
                  }))
                }
              />

              <div className="flex justify-end pt-2">
                <Button
                  type="submit"
                  variant="secondary"
                  isLoading={savingAdminSettings}
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                  Save Business &amp; SEO Settings
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
      )}
    </div>
  );
}
