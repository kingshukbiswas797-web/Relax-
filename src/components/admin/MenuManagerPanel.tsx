"use client";

import * as React from "react";
import type { AdminRole, DietaryType } from "@prisma/client";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import {
  createMenuCategoryAction,
  createMenuItemAction,
  deleteMenuCategoryAction,
  deleteMenuItemAction,
  updateMenuCategoryAction,
  updateMenuItemAction,
} from "@/app/admin/actions";
import type {
  AdminMenuCategoryRow,
  AdminMenuItemRow,
} from "@/components/admin/AdminTypes";
import { ImageUploadField } from "@/components/admin/ImageUploadField";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SlotImage,
  Textarea,
  useToast,
} from "@/components/ui";

export interface MenuManagerPanelProps {
  currentUserRole: AdminRole;
  categories: AdminMenuCategoryRow[];
  menuItems: AdminMenuItemRow[];
  onUpsertCategory: (row: AdminMenuCategoryRow) => void;
  onDeleteCategory: (id: string) => void;
  onUpsertItem: (row: AdminMenuItemRow) => void;
  onDeleteItem: (id: string) => void;
}

const DIETARY_OPTIONS = [
  { value: "VEG", label: "Vegetarian" },
  { value: "NON_VEG", label: "Non-Vegetarian" },
  { value: "EGG", label: "Contains Egg" },
  { value: "VEGAN", label: "Vegan" },
];

const DIETARY_FILTER_OPTIONS = [
  { value: "ALL", label: "All Dietary Types" },
  ...DIETARY_OPTIONS,
];

function dietaryBadgeVariant(type: DietaryType) {
  switch (type) {
    case "VEG":
      return "veg" as const;
    case "NON_VEG":
      return "nonveg" as const;
    case "EGG":
      return "egg" as const;
    case "VEGAN":
      return "vegan" as const;
  }
}

function formatPaiseAsRupeesInput(paise: number | null): string {
  if (paise === null || paise === undefined) return "";
  return (paise / 100).toFixed(paise % 100 === 0 ? 0 : 2);
}

function parseRupeesToPaise(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100);
}

export function MenuManagerPanel({
  currentUserRole,
  categories,
  menuItems,
  onUpsertCategory,
  onDeleteCategory,
  onUpsertItem,
  onDeleteItem,
}: MenuManagerPanelProps) {
  const { pushToast } = useToast();
  const isAdmin = currentUserRole === "ADMIN";

  const [subTab, setSubTab] = React.useState<"items" | "categories">("items");
  const [categoryFilter, setCategoryFilter] = React.useState("ALL");
  const [dietaryFilter, setDietaryFilter] = React.useState("ALL");
  const [search, setSearch] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  // Item modal state
  const [itemModalOpen, setItemModalOpen] = React.useState(false);
  const [editingItemId, setEditingItemId] = React.useState<string | null>(null);
  const [itemForm, setItemForm] = React.useState({
    categoryId: categories[0]?.id ?? "",
    name: "",
    description: "",
    priceRupees: "",
    priceDisplayLabel: "",
    dietaryType: "VEG" as DietaryType,
    specialTagsText: "",
    spiceLevel: "",
    isFeatured: false,
    isRecommended: false,
    isAvailable: true,
    isOrderable: false,
    prepTimeMinutes: "",
    taxRateBps: "",
    imageUrl: "",
    imageAlt: "",
    slotKey: "",
    displayOrder: "0",
  });

  // Category modal state
  const [catModalOpen, setCatModalOpen] = React.useState(false);
  const [editingCatId, setEditingCatId] = React.useState<string | null>(null);
  const [catForm, setCatForm] = React.useState({
    name: "",
    description: "",
    imageUrl: "",
    imageAlt: "",
    slotKey: "",
    displayOrder: "0",
    isActive: true,
    isFeatured: false,
  });

  const filteredItems = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (categoryFilter !== "ALL" && item.categoryId !== categoryFilter) return false;
      if (dietaryFilter !== "ALL" && item.dietaryType !== dietaryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        item.specialTags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [menuItems, categoryFilter, dietaryFilter, search]);

  const openCreateItem = () => {
    setEditingItemId(null);
    setItemForm({
      categoryId: categories[0]?.id ?? "",
      name: "",
      description: "",
      priceRupees: "",
      priceDisplayLabel: "",
      dietaryType: "VEG",
      specialTagsText: "",
      spiceLevel: "",
      isFeatured: false,
      isRecommended: false,
      isAvailable: true,
      isOrderable: false,
      prepTimeMinutes: "",
      taxRateBps: "",
      imageUrl: "",
      imageAlt: "",
      slotKey: "",
      displayOrder: String(menuItems.length + 1),
    });
    setItemModalOpen(true);
  };

  const openEditItem = (item: AdminMenuItemRow) => {
    setEditingItemId(item.id);
    setItemForm({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description ?? "",
      priceRupees: formatPaiseAsRupeesInput(item.priceInPaise),
      priceDisplayLabel: item.priceDisplayLabel ?? "",
      dietaryType: item.dietaryType,
      specialTagsText: item.specialTags.join(", "),
      spiceLevel: item.spiceLevel !== null ? String(item.spiceLevel) : "",
      isFeatured: item.isFeatured,
      isRecommended: item.isRecommended,
      isAvailable: item.isAvailable,
      isOrderable: item.isOrderable,
      prepTimeMinutes:
        item.prepTimeMinutes !== null ? String(item.prepTimeMinutes) : "",
      taxRateBps: item.taxRateBps !== null ? String(item.taxRateBps) : "",
      imageUrl: item.imageUrl ?? "",
      imageAlt: item.imageAlt ?? "",
      slotKey: item.slotKey ?? "",
      displayOrder: String(item.displayOrder),
    });
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        categoryId: itemForm.categoryId,
        name: itemForm.name,
        description: itemForm.description || null,
        priceInPaise: parseRupeesToPaise(itemForm.priceRupees),
        priceDisplayLabel: itemForm.priceDisplayLabel || null,
        dietaryType: itemForm.dietaryType,
        specialTags: itemForm.specialTagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        spiceLevel: itemForm.spiceLevel.trim()
          ? Number.parseInt(itemForm.spiceLevel, 10)
          : null,
        isFeatured: itemForm.isFeatured,
        isRecommended: itemForm.isRecommended,
        isAvailable: itemForm.isAvailable,
        isOrderable: itemForm.isOrderable,
        prepTimeMinutes: itemForm.prepTimeMinutes.trim()
          ? Number.parseInt(itemForm.prepTimeMinutes, 10)
          : null,
        taxRateBps: itemForm.taxRateBps.trim()
          ? Number.parseInt(itemForm.taxRateBps, 10)
          : null,
        imageUrl: itemForm.imageUrl.trim() || null,
        imageAlt: itemForm.imageAlt.trim() || null,
        slotKey: itemForm.slotKey.trim() || null,
        displayOrder: Number.parseInt(itemForm.displayOrder || "0", 10) || 0,
      };

      const res = editingItemId
        ? await updateMenuItemAction(editingItemId, payload)
        : await createMenuItemAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save menu item",
          description: res.error.message,
        });
        return;
      }

      onUpsertItem(res.data);
      setItemModalOpen(false);
      pushToast({
        tone: "success",
        title: editingItemId ? "Menu item updated" : "Menu item added",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleItemFlag = async (
    item: AdminMenuItemRow,
    field: "isAvailable" | "isFeatured" | "isRecommended"
  ) => {
    setBusyId(item.id);
    try {
      const res = await updateMenuItemAction(item.id, {
        [field]: !item[field],
      });
      if (!res.ok) {
        pushToast({ tone: "error", title: "Update failed", description: res.error.message });
        return;
      }
      onUpsertItem(res.data);
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteItem = async (item: AdminMenuItemRow) => {
    setBusyId(item.id);
    try {
      const res = await deleteMenuItemAction(item.id);
      if (!res.ok) {
        pushToast({ tone: "error", title: "Delete failed", description: res.error.message });
        return;
      }
      onDeleteItem(item.id);
      pushToast({ tone: "success", title: `Deleted "${item.name}"` });
    } finally {
      setBusyId(null);
    }
  };

  const openCreateCategory = () => {
    setEditingCatId(null);
    setCatForm({
      name: "",
      description: "",
      imageUrl: "",
      imageAlt: "",
      slotKey: "",
      displayOrder: String(categories.length + 1),
      isActive: true,
      isFeatured: false,
    });
    setCatModalOpen(true);
  };

  const openEditCategory = (cat: AdminMenuCategoryRow) => {
    setEditingCatId(cat.id);
    setCatForm({
      name: cat.name,
      description: cat.description ?? "",
      imageUrl: cat.imageUrl ?? "",
      imageAlt: cat.imageAlt ?? "",
      slotKey: cat.slotKey ?? "",
      displayOrder: String(cat.displayOrder),
      isActive: cat.isActive,
      isFeatured: cat.isFeatured,
    });
    setCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: catForm.name,
        description: catForm.description || null,
        imageUrl: catForm.imageUrl.trim() || null,
        imageAlt: catForm.imageAlt.trim() || null,
        slotKey: catForm.slotKey.trim() || null,
        displayOrder: Number.parseInt(catForm.displayOrder || "0", 10) || 0,
        isActive: catForm.isActive,
        isFeatured: catForm.isFeatured,
      };

      const res = editingCatId
        ? await updateMenuCategoryAction(editingCatId, payload)
        : await createMenuCategoryAction(payload);

      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save category",
          description: res.error.message,
        });
        return;
      }

      onUpsertCategory(res.data);
      setCatModalOpen(false);
      pushToast({
        tone: "success",
        title: editingCatId ? "Category updated" : "Category created",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategory = async (cat: AdminMenuCategoryRow) => {
    if (!isAdmin) return;
    setBusyId(cat.id);
    try {
      const res = await deleteMenuCategoryAction(cat.id);
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Cannot delete category",
          description: res.error.message,
        });
        return;
      }
      onDeleteCategory(cat.id);
      pushToast({ tone: "success", title: `Deleted category "${cat.name}"` });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card tone="warm">
        <CardHeader className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-2xl text-[#4A3728]">
                Restaurant Menu &amp; Categories
              </CardTitle>
              <CardDescription>
                Manage dishes, dietary labels, recommendations, availability, and
                optional prices (leave price blank to display “Price available on
                request”).
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {subTab === "items" ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  onClick={openCreateItem}
                  disabled={categories.length === 0}
                >
                  Add Menu Dish
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
                  onClick={openCreateCategory}
                >
                  Add Category
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={subTab === "items" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("items")}
            >
              Menu Dishes ({menuItems.length})
            </Button>
            <Button
              variant={subTab === "categories" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setSubTab("categories")}
            >
              Categories ({categories.length})
            </Button>
          </div>

          {subTab === "items" ? (
            <div className="grid gap-3 md:grid-cols-[1fr_200px_180px]">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#4A3728]/55"
                  aria-hidden="true"
                />
                <Input
                  aria-label="Search menu dishes"
                  placeholder="Search dish name, tag, or category..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select
                aria-label="Filter by category"
                value={categoryFilter}
                options={[
                  { value: "ALL", label: "All Categories" },
                  ...categories.map((c) => ({ value: c.id, label: c.name })),
                ]}
                onChange={(e) => setCategoryFilter(e.target.value)}
              />
              <Select
                aria-label="Filter by dietary type"
                value={dietaryFilter}
                options={DIETARY_FILTER_OPTIONS}
                onChange={(e) => setDietaryFilter(e.target.value)}
              />
            </div>
          ) : null}
        </CardHeader>

        <CardContent className="space-y-3">
          {subTab === "items" ? (
            filteredItems.length === 0 ? (
              <EmptyState
                title="No matching menu dishes"
                description="Add a dish or adjust your category and dietary filters."
                actionLabel="Add Menu Dish"
                onAction={openCreateItem}
              />
            ) : (
              filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="flex min-w-0 flex-1 gap-3.5">
                    <div className="hidden w-20 shrink-0 sm:block">
                      <SlotImage
                        slotKey={item.slotKey || "signature_biryani"}
                        src={item.imageUrl}
                        alt={item.imageAlt || item.name}
                        aspectRatio="4:3"
                        roundedClassName="rounded-lg"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-lg font-semibold text-[#4A3728]">
                          {item.name}
                        </span>
                        <Badge variant={dietaryBadgeVariant(item.dietaryType)}>
                          {item.dietaryType}
                        </Badge>
                        <Badge variant="oat">{item.categoryName}</Badge>
                        {item.isFeatured ? <Badge variant="rust">Featured</Badge> : null}
                        {item.isRecommended ? (
                          <Badge variant="mocha">Recommended</Badge>
                        ) : null}
                        {!item.isAvailable ? (
                          <Badge variant="outline">Unavailable</Badge>
                        ) : null}
                      </div>
                      {item.description ? (
                        <p className="line-clamp-2 text-sm text-[#2A2A2A]/80">
                          {item.description}
                        </p>
                      ) : null}
                      <p className="text-xs text-[#2A2A2A]/75">
                        <strong>Price:</strong>{" "}
                        {item.priceInPaise !== null
                          ? `₹${(item.priceInPaise / 100).toFixed(
                              item.priceInPaise % 100 === 0 ? 0 : 2
                            )}`
                          : item.priceDisplayLabel || "Price available on request"}
                        {item.specialTags.length > 0
                          ? ` • Tags: ${item.specialTags.join(", ")}`
                          : ""}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant={item.isAvailable ? "sage" : "outline"}
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => handleToggleItemFlag(item, "isAvailable")}
                    >
                      {item.isAvailable ? "Available" : "Hidden"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                      onClick={() => openEditItem(item)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busyId === item.id}
                      leftIcon={
                        <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                      }
                      onClick={() => handleDeleteItem(item)}
                      aria-label={`Delete ${item.name}`}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              ))
            )
          ) : categories.length === 0 ? (
            <EmptyState
              title="No menu categories yet"
              description="Create your first cuisine category to organize dishes."
              actionLabel="Add Category"
              onAction={openCreateCategory}
            />
          ) : (
            categories.map((cat) => (
              <div
                key={cat.id}
                className="flex flex-col gap-3 rounded-xl border border-[#4A3728]/15 bg-[#F5EFE6]/70 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-serif text-xl font-semibold text-[#4A3728]">
                      {cat.name}
                    </span>
                    <Badge variant="oat">{cat.itemCount} dishes</Badge>
                    {cat.isFeatured ? <Badge variant="rust">Featured</Badge> : null}
                    <Badge variant={cat.isActive ? "sage" : "outline"}>
                      {cat.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                  {cat.description ? (
                    <p className="text-sm text-[#2A2A2A]/80">{cat.description}</p>
                  ) : null}
                </div>

                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
                    onClick={() => openEditCategory(cat)}
                  >
                    Edit
                  </Button>
                  {isAdmin ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      loading={busyId === cat.id}
                      leftIcon={
                        <Trash2 className="h-3.5 w-3.5 text-[#A44A3F]" aria-hidden="true" />
                      }
                      onClick={() => handleDeleteCategory(cat)}
                      aria-label={`Delete category ${cat.name}`}
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Item Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItemId ? "Edit Menu Dish" : "Add Menu Dish"}
        size="lg"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              required
              value={itemForm.categoryId}
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, categoryId: e.target.value }))
              }
            />
            <Input
              label="Dish Name"
              required
              value={itemForm.name}
              onChange={(e) => setItemForm((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={itemForm.description}
            onChange={(e) =>
              setItemForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Price (INR ₹)"
              type="number"
              step="0.01"
              min="0"
              placeholder="Leave blank if unset"
              value={itemForm.priceRupees}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, priceRupees: e.target.value }))
              }
              hint="Optional — never fabricate prices"
            />
            <Input
              label="Custom Price Label"
              placeholder="e.g. Seasonal / On Request"
              value={itemForm.priceDisplayLabel}
              onChange={(e) =>
                setItemForm((prev) => ({
                  ...prev,
                  priceDisplayLabel: e.target.value,
                }))
              }
            />
            <Select
              label="Dietary Type"
              value={itemForm.dietaryType}
              options={DIETARY_OPTIONS}
              onChange={(e) =>
                setItemForm((prev) => ({
                  ...prev,
                  dietaryType: e.target.value as DietaryType,
                }))
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Special Tags (comma-separated)"
              placeholder="Chef Signature, Dum Cooked"
              value={itemForm.specialTagsText}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, specialTagsText: e.target.value }))
              }
            />
            <Input
              label="Spice Level (0–5)"
              type="number"
              min="0"
              max="5"
              value={itemForm.spiceLevel}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, spiceLevel: e.target.value }))
              }
            />
            <Input
              label="Display Order"
              type="number"
              min="0"
              value={itemForm.displayOrder}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
            />
          </div>

          <div className="grid gap-3 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4 sm:grid-cols-2">
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={itemForm.isAvailable}
                onChange={(e) =>
                  setItemForm((prev) => ({ ...prev, isAvailable: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Available on Menu</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={itemForm.isFeatured}
                onChange={(e) =>
                  setItemForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Featured Dish</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={itemForm.isRecommended}
                onChange={(e) =>
                  setItemForm((prev) => ({
                    ...prev,
                    isRecommended: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Chef Recommended</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={itemForm.isOrderable}
                onChange={(e) =>
                  setItemForm((prev) => ({ ...prev, isOrderable: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Future Online Orderable Flag</span>
            </label>
          </div>

          <ImageUploadField
            label="Dish Photo"
            value={itemForm.imageUrl}
            alt={itemForm.imageAlt || itemForm.name || "Menu dish"}
            slotKey={itemForm.slotKey || "signature_biryani"}
            onChange={(nextUrl) =>
              setItemForm((prev) => ({ ...prev, imageUrl: nextUrl }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Image Alt Text"
              value={itemForm.imageAlt}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, imageAlt: e.target.value }))
              }
            />
            <Input
              label="Fallback Slot Key (Optional)"
              placeholder="signature_biryani"
              value={itemForm.slotKey}
              onChange={(e) =>
                setItemForm((prev) => ({ ...prev, slotKey: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setItemModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingItemId ? "Save Changes" : "Create Dish"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCatId ? "Edit Menu Category" : "Add Menu Category"}
        size="lg"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Category Name"
              required
              value={catForm.name}
              onChange={(e) => setCatForm((prev) => ({ ...prev, name: e.target.value }))}
            />
            <Input
              label="Display Order"
              type="number"
              min="0"
              value={catForm.displayOrder}
              onChange={(e) =>
                setCatForm((prev) => ({ ...prev, displayOrder: e.target.value }))
              }
            />
          </div>

          <Textarea
            label="Description"
            rows={3}
            value={catForm.description}
            onChange={(e) =>
              setCatForm((prev) => ({ ...prev, description: e.target.value }))
            }
          />

          <div className="flex flex-wrap gap-6 rounded-xl border border-[#4A3728]/15 bg-[#FAF6F0] p-4">
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={catForm.isActive}
                onChange={(e) =>
                  setCatForm((prev) => ({ ...prev, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Active Category</span>
            </label>
            <label className="flex items-center gap-2.5 text-sm text-[#4A3728]">
              <input
                type="checkbox"
                checked={catForm.isFeatured}
                onChange={(e) =>
                  setCatForm((prev) => ({ ...prev, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              <span>Featured on Homepage</span>
            </label>
          </div>

          <ImageUploadField
            label="Category Photo"
            value={catForm.imageUrl}
            alt={catForm.imageAlt || catForm.name || "Menu category"}
            slotKey={catForm.slotKey || "category_indian"}
            onChange={(nextUrl) =>
              setCatForm((prev) => ({ ...prev, imageUrl: nextUrl }))
            }
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Image Alt Text"
              value={catForm.imageAlt}
              onChange={(e) =>
                setCatForm((prev) => ({ ...prev, imageAlt: e.target.value }))
              }
            />
            <Input
              label="Fallback Slot Key"
              placeholder="category_indian"
              value={catForm.slotKey}
              onChange={(e) =>
                setCatForm((prev) => ({ ...prev, slotKey: e.target.value }))
              }
            />
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCatModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {editingCatId ? "Save Category" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
