"use client";

import * as React from "react";
import { Pencil, Plus, Search, Sparkles, Star, Trash2 } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  EmptyState,
  ErrorState,
  Input,
  Modal,
  Pagination,
  Select,
  Skeleton,
  SlotImage,
  Textarea,
  useToast,
} from "@/components/ui";
import { AdminApiError, adminFetch, formatEnumLabel, formatInrPrice } from "./adminApi";
import type { DietaryType, MenuCategoryDTO, MenuItemDTO, PaginationMeta } from "./AdminTypes";
import { ImageUploadField } from "./ImageUploadField";

const DIETARY_OPTIONS: Array<{ value: DietaryType; label: string }> = [
  { value: "VEG", label: "Vegetarian" },
  { value: "NON_VEG", label: "Non-Vegetarian" },
  { value: "VEGAN", label: "Vegan" },
  { value: "EGG", label: "Egg" },
];

export function MenuManagerPanel() {
  const { showToast } = useToast();

  const [subTab, setSubTab] = React.useState<"items" | "categories">("items");
  const [categories, setCategories] = React.useState<MenuCategoryDTO[]>([]);
  const [items, setItems] = React.useState<MenuItemDTO[]>([]);
  const [meta, setMeta] = React.useState<PaginationMeta>({
    page: 1,
    limit: 24,
    total: 0,
    totalPages: 1,
  });

  const [filterCategory, setFilterCategory] = React.useState("");
  const [filterDietary, setFilterDietary] = React.useState("");
  const [searchInput, setSearchInput] = React.useState("");
  const [appliedSearch, setAppliedSearch] = React.useState("");
  const [page, setPage] = React.useState(1);

  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Item modal state
  const [itemModalOpen, setItemModalOpen] = React.useState(false);
  const [editingItem, setEditingItem] = React.useState<MenuItemDTO | null>(null);
  const [itemSaving, setItemSaving] = React.useState(false);
  const [itemFormError, setItemFormError] = React.useState<string | null>(null);
  const [itemForm, setItemForm] = React.useState({
    categoryId: "",
    name: "",
    description: "",
    price: "",
    priceNote: "",
    imageUrl: "",
    imageSlotKey: "food_categories",
    dietaryType: "VEG" as DietaryType,
    spiceLevel: "",
    tagsText: "",
    displayOrder: "0",
    isAvailable: true,
    isFeatured: false,
    isSpecialRecommendation: false,
  });

  // Category modal state
  const [catModalOpen, setCatModalOpen] = React.useState(false);
  const [editingCat, setEditingCat] = React.useState<MenuCategoryDTO | null>(null);
  const [catSaving, setCatSaving] = React.useState(false);
  const [catFormError, setCatFormError] = React.useState<string | null>(null);
  const [catForm, setCatForm] = React.useState({
    name: "",
    description: "",
    displayOrder: "0",
    isFeatured: false,
    isActive: true,
  });

  const loadCategories = React.useCallback(async () => {
    const res = await adminFetch<MenuCategoryDTO[]>(
      "/api/categories?includeInactive=true"
    );
    setCategories(res.data);
    return res.data;
  }, []);

  const loadItems = React.useCallback(async () => {
    const params = new URLSearchParams({
      includeUnavailable: "true",
      page: String(page),
      limit: "24",
    });
    if (filterCategory) params.set("category", filterCategory);
    if (filterDietary) params.set("dietary", filterDietary);
    if (appliedSearch) params.set("search", appliedSearch);

    const res = await adminFetch<MenuItemDTO[]>(`/api/menu?${params.toString()}`);
    setItems(res.data);
    if (res.meta) setMeta(res.meta);
  }, [page, filterCategory, filterDietary, appliedSearch]);

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      await Promise.all([loadCategories(), loadItems()]);
    } catch (err) {
      setError(
        err instanceof AdminApiError ? err.message : "Failed to load menu data."
      );
    } finally {
      setLoading(false);
    }
  }, [loadCategories, loadItems]);

  React.useEffect(() => {
    let active = true;
    (async () => {
      try {
        const params = new URLSearchParams({
          includeUnavailable: "true",
          page: String(page),
          limit: "24",
        });
        if (filterCategory) params.set("category", filterCategory);
        if (filterDietary) params.set("dietary", filterDietary);
        if (appliedSearch) params.set("search", appliedSearch);

        const [catRes, itemRes] = await Promise.all([
          adminFetch<MenuCategoryDTO[]>("/api/categories?includeInactive=true"),
          adminFetch<MenuItemDTO[]>(`/api/menu?${params.toString()}`),
        ]);
        if (!active) return;
        setCategories(catRes.data);
        setItems(itemRes.data);
        if (itemRes.meta) setMeta(itemRes.meta);
        setError(null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof AdminApiError ? err.message : "Failed to load menu data."
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [page, filterCategory, filterDietary, appliedSearch]);

  function openCreateItem() {
    setEditingItem(null);
    setItemFormError(null);
    setItemForm({
      categoryId: categories[0]?.id ?? "",
      name: "",
      description: "",
      price: "",
      priceNote: "",
      imageUrl: "",
      imageSlotKey: "food_categories",
      dietaryType: "VEG",
      spiceLevel: "",
      tagsText: "",
      displayOrder: "0",
      isAvailable: true,
      isFeatured: false,
      isSpecialRecommendation: false,
    });
    setItemModalOpen(true);
  }

  function openEditItem(item: MenuItemDTO) {
    setEditingItem(item);
    setItemFormError(null);
    setItemForm({
      categoryId: item.categoryId,
      name: item.name,
      description: item.description,
      price: item.price !== null ? String(item.price) : "",
      priceNote: item.priceNote ?? "",
      imageUrl: item.imageUrl ?? "",
      imageSlotKey: item.imageSlotKey ?? "food_categories",
      dietaryType: item.dietaryType,
      spiceLevel: item.spiceLevel ?? "",
      tagsText: item.tags.join(", "),
      displayOrder: String(item.displayOrder),
      isAvailable: item.isAvailable,
      isFeatured: item.isFeatured,
      isSpecialRecommendation: item.isSpecialRecommendation,
    });
    setItemModalOpen(true);
  }

  async function handleSaveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setItemFormError(null);

    const parsedPrice =
      itemForm.price.trim() === "" ? null : Number(itemForm.price.trim());
    if (parsedPrice !== null && (!Number.isFinite(parsedPrice) || parsedPrice < 0)) {
      setItemFormError("Price must be blank or a valid non-negative number.");
      return;
    }

    const tags = itemForm.tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const body = {
      categoryId: itemForm.categoryId,
      name: itemForm.name.trim(),
      description: itemForm.description.trim(),
      price: parsedPrice,
      priceNote: itemForm.priceNote.trim() || null,
      imageUrl: itemForm.imageUrl.trim() || null,
      imageSlotKey: itemForm.imageSlotKey.trim() || null,
      dietaryType: itemForm.dietaryType,
      spiceLevel: itemForm.spiceLevel.trim() || null,
      tags,
      displayOrder: Number(itemForm.displayOrder) || 0,
      isAvailable: itemForm.isAvailable,
      isFeatured: itemForm.isFeatured,
      isSpecialRecommendation: itemForm.isSpecialRecommendation,
    };

    setItemSaving(true);
    try {
      if (editingItem) {
        await adminFetch(`/api/menu/${editingItem.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: "Menu item updated", variant: "success" });
      } else {
        await adminFetch("/api/menu", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: "Menu item created", variant: "success" });
      }
      setItemModalOpen(false);
      await loadAll();
    } catch (err) {
      setItemFormError(
        err instanceof AdminApiError ? err.message : "Failed to save menu item."
      );
    } finally {
      setItemSaving(false);
    }
  }

  async function handleDeleteItem(item: MenuItemDTO) {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await adminFetch(`/api/menu/${item.id}`, { method: "DELETE" });
      showToast({ title: `Deleted ${item.name}`, variant: "success" });
      await loadAll();
    } catch (err) {
      showToast({
        title: "Delete failed",
        description: err instanceof AdminApiError ? err.message : "Unable to delete item.",
        variant: "error",
      });
    }
  }

  async function handleToggleAvailability(item: MenuItemDTO) {
    try {
      await adminFetch(`/api/menu/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      showToast({
        title: `${item.name} marked ${!item.isAvailable ? "available" : "unavailable"}`,
        variant: "success",
      });
      await loadItems();
    } catch (err) {
      showToast({
        title: "Update failed",
        description: err instanceof AdminApiError ? err.message : "Unable to update item.",
        variant: "error",
      });
    }
  }

  function openCreateCategory() {
    setEditingCat(null);
    setCatFormError(null);
    setCatForm({
      name: "",
      description: "",
      displayOrder: String(categories.length + 1),
      isFeatured: false,
      isActive: true,
    });
    setCatModalOpen(true);
  }

  function openEditCategory(cat: MenuCategoryDTO) {
    setEditingCat(cat);
    setCatFormError(null);
    setCatForm({
      name: cat.name,
      description: cat.description ?? "",
      displayOrder: String(cat.displayOrder),
      isFeatured: cat.isFeatured,
      isActive: cat.isActive,
    });
    setCatModalOpen(true);
  }

  async function handleSaveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCatFormError(null);
    const body = {
      name: catForm.name.trim(),
      description: catForm.description.trim() || null,
      displayOrder: Number(catForm.displayOrder) || 0,
      isFeatured: catForm.isFeatured,
      isActive: catForm.isActive,
    };

    setCatSaving(true);
    try {
      if (editingCat) {
        await adminFetch(`/api/categories/${editingCat.id}`, {
          method: "PATCH",
          body: JSON.stringify(body),
        });
        showToast({ title: "Category updated", variant: "success" });
      } else {
        await adminFetch("/api/categories", {
          method: "POST",
          body: JSON.stringify(body),
        });
        showToast({ title: "Category created", variant: "success" });
      }
      setCatModalOpen(false);
      await loadAll();
    } catch (err) {
      setCatFormError(
        err instanceof AdminApiError ? err.message : "Failed to save category."
      );
    } finally {
      setCatSaving(false);
    }
  }

  async function handleDeleteCategory(cat: MenuCategoryDTO) {
    if (!window.confirm(`Delete category "${cat.name}"? Categories with items cannot be deleted.`)) {
      return;
    }
    try {
      await adminFetch(`/api/categories/${cat.id}`, { method: "DELETE" });
      showToast({ title: `Deleted category ${cat.name}`, variant: "success" });
      await loadAll();
    } catch (err) {
      showToast({
        title: "Cannot delete category",
        description: err instanceof AdminApiError ? err.message : "Delete failed.",
        variant: "error",
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#4A3728]">
            Menu &amp; Categories
          </h2>
          <p className="text-sm text-[#5C534B]">
            Manage dishes, optional INR prices, availability, and the 7 restaurant categories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border border-[#D5C8B6] bg-[#FAF6F0] p-1">
            <button
              type="button"
              onClick={() => setSubTab("items")}
              className={`min-h-[40px] rounded px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                subTab === "items"
                  ? "bg-[#4A3728] text-[#FAF6F0]"
                  : "text-[#4A3728] hover:bg-[#E6DDD0]"
              }`}
            >
              Dishes ({meta.total})
            </button>
            <button
              type="button"
              onClick={() => setSubTab("categories")}
              className={`min-h-[40px] rounded px-3.5 text-sm font-medium transition-colors cursor-pointer ${
                subTab === "categories"
                  ? "bg-[#4A3728] text-[#FAF6F0]"
                  : "text-[#4A3728] hover:bg-[#E6DDD0]"
              }`}
            >
              Categories ({categories.length})
            </button>
          </div>

          {subTab === "items" ? (
            <Button variant="primary" onClick={openCreateItem} disabled={categories.length === 0}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Dish
            </Button>
          ) : (
            <Button variant="primary" onClick={openCreateCategory}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Category
            </Button>
          )}
        </div>
      </div>

      {error && (
        <ErrorState
          description={error}
          action={
            <Button variant="outline" onClick={() => void loadAll()}>
              Retry
            </Button>
          }
        />
      )}

      {subTab === "items" && (
        <>
          <Card>
            <CardContent className="pt-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPage(1);
                  setAppliedSearch(searchInput.trim());
                }}
                className="grid gap-3 md:grid-cols-4"
              >
                <Input
                  label="Search dishes"
                  placeholder="Biryani, tandoor, paneer..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <Select
                  label="Category"
                  value={filterCategory}
                  onChange={(e) => {
                    setFilterCategory(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: "", label: "All categories" },
                    ...categories.map((c) => ({ value: c.slug, label: c.name })),
                  ]}
                />
                <Select
                  label="Dietary"
                  value={filterDietary}
                  onChange={(e) => {
                    setFilterDietary(e.target.value);
                    setPage(1);
                  }}
                  options={[
                    { value: "", label: "All dietary types" },
                    ...DIETARY_OPTIONS,
                  ]}
                />
                <div className="flex items-end gap-2">
                  <Button type="submit" variant="secondary" className="w-full">
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Filter
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {loading ? (
            <div className="grid gap-4 md:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-40 w-full rounded-lg" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="No menu items matched"
              description="Try clearing your search filters or add a new dish."
              action={
                <Button variant="primary" onClick={openCreateItem}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add Dish
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {items.map((item) => (
                <Card key={item.id} elevated>
                  <CardContent className="flex flex-col gap-4 pt-5 sm:flex-row">
                    <div className="w-full shrink-0 overflow-hidden rounded-md border border-[#D5C8B6] sm:w-28">
                      <SlotImage
                        slotKey="food_categories"
                        src={item.imageUrl}
                        alt={item.name}
                        aspectRatio="4:3"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-[#4A3728]">
                            {item.name}
                          </h3>
                          <p className="text-xs text-[#5C534B]">
                            {item.category?.name ?? "Uncategorized"} · Order {item.displayOrder}
                          </p>
                        </div>
                        <span className="text-sm font-semibold text-[#4A3728]">
                          {item.price !== null
                            ? formatInrPrice(item.price)
                            : item.priceNote || "Price not set"}
                        </span>
                      </div>

                      <p className="line-clamp-2 text-sm text-[#2A2A2A]">
                        {item.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        <Badge
                          variant={
                            item.dietaryType === "VEG"
                              ? "veg"
                              : item.dietaryType === "NON_VEG"
                                ? "nonVeg"
                                : item.dietaryType === "VEGAN"
                                  ? "vegan"
                                  : "egg"
                          }
                        >
                          {formatEnumLabel(item.dietaryType)}
                        </Badge>
                        <Badge variant={item.isAvailable ? "sage" : "cancelled"}>
                          {item.isAvailable ? "Available" : "Unavailable"}
                        </Badge>
                        {item.isFeatured && (
                          <Badge variant="mocha">
                            <Star className="h-3 w-3" aria-hidden="true" />
                            Featured
                          </Badge>
                        )}
                        {item.isSpecialRecommendation && (
                          <Badge variant="rust">
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Special
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openEditItem(item)}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleToggleAvailability(item)}
                        >
                          {item.isAvailable ? "Mark Unavailable" : "Mark Available"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => void handleDeleteItem(item)}
                          className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          <Pagination
            currentPage={meta.page}
            totalPages={meta.totalPages}
            onPageChange={setPage}
          />
        </>
      )}

      {subTab === "categories" && (
        <div className="grid gap-4 md:grid-cols-2">
          {categories.map((cat) => (
            <Card key={cat.id} elevated>
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#4A3728]">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-[#5C534B]">
                      Slug: <code>{cat.slug}</code> · Order {cat.displayOrder} ·{" "}
                      {cat.itemCount ?? cat._count?.items ?? 0} dishes
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant={cat.isActive ? "sage" : "cancelled"}>
                      {cat.isActive ? "Active" : "Hidden"}
                    </Badge>
                    {cat.isFeatured && <Badge variant="mocha">Featured</Badge>}
                  </div>
                </div>
                {cat.description && (
                  <p className="text-sm text-[#2A2A2A]">{cat.description}</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEditCategory(cat)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDeleteCategory(cat)}
                    className="text-[#8B3D33] hover:bg-[#F8EAE8]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Menu Item Create/Edit Modal */}
      <Modal
        open={itemModalOpen}
        onClose={() => setItemModalOpen(false)}
        title={editingItem ? `Edit Dish: ${editingItem.name}` : "Add Menu Dish"}
        maxWidthClass="max-w-2xl"
      >
        <form onSubmit={handleSaveItem} className="space-y-4">
          {itemFormError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {itemFormError}
            </p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Dish Name"
              required
              value={itemForm.name}
              onChange={(e) => setItemForm((f) => ({ ...f, name: e.target.value }))}
            />
            <Select
              label="Category"
              required
              value={itemForm.categoryId}
              onChange={(e) =>
                setItemForm((f) => ({ ...f, categoryId: e.target.value }))
              }
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>

          <Textarea
            label="Description"
            required
            rows={3}
            value={itemForm.description}
            onChange={(e) =>
              setItemForm((f) => ({ ...f, description: e.target.value }))
            }
            helperText="At least 5 characters."
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              type="number"
              min="0"
              step="0.01"
              label="Price (INR, optional)"
              placeholder="Leave blank if unconfigured"
              value={itemForm.price}
              onChange={(e) => setItemForm((f) => ({ ...f, price: e.target.value }))}
            />
            <Input
              label="Price Note (optional)"
              placeholder="e.g. Price available on request"
              value={itemForm.priceNote}
              onChange={(e) =>
                setItemForm((f) => ({ ...f, priceNote: e.target.value }))
              }
            />
            <Select
              label="Dietary Type"
              value={itemForm.dietaryType}
              onChange={(e) =>
                setItemForm((f) => ({
                  ...f,
                  dietaryType: e.target.value as DietaryType,
                }))
              }
              options={DIETARY_OPTIONS}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Spice Level (optional)"
              placeholder="Mild / Medium / Spicy"
              value={itemForm.spiceLevel}
              onChange={(e) =>
                setItemForm((f) => ({ ...f, spiceLevel: e.target.value }))
              }
            />
            <Input
              label="Tags (comma-separated)"
              placeholder="Signature, Dum Cooked"
              value={itemForm.tagsText}
              onChange={(e) =>
                setItemForm((f) => ({ ...f, tagsText: e.target.value }))
              }
            />
            <Input
              type="number"
              min="0"
              label="Display Order"
              value={itemForm.displayOrder}
              onChange={(e) =>
                setItemForm((f) => ({ ...f, displayOrder: e.target.value }))
              }
            />
          </div>

          <ImageUploadField
            label="Dish Photo"
            slotKey="food_categories"
            value={itemForm.imageUrl}
            onChange={(url) => setItemForm((f) => ({ ...f, imageUrl: url }))}
          />

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={itemForm.isAvailable}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, isAvailable: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Available on public menu
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={itemForm.isFeatured}
                onChange={(e) =>
                  setItemForm((f) => ({ ...f, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Featured dish
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={itemForm.isSpecialRecommendation}
                onChange={(e) =>
                  setItemForm((f) => ({
                    ...f,
                    isSpecialRecommendation: e.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Special recommendation
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[#E6DDD0] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setItemModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={itemSaving}>
              {editingItem ? "Save Changes" : "Create Dish"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Category Create/Edit Modal */}
      <Modal
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title={editingCat ? `Edit Category: ${editingCat.name}` : "Add Menu Category"}
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {catFormError && (
            <p role="alert" className="rounded-md border border-[#A44A3F] bg-[#F8EAE8] p-3 text-sm text-[#8B3D33]">
              {catFormError}
            </p>
          )}
          <Input
            label="Category Name"
            required
            value={catForm.name}
            onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
          />
          <Textarea
            label="Description (optional)"
            rows={3}
            value={catForm.description}
            onChange={(e) =>
              setCatForm((f) => ({ ...f, description: e.target.value }))
            }
          />
          <Input
            type="number"
            min="0"
            label="Display Order"
            value={catForm.displayOrder}
            onChange={(e) =>
              setCatForm((f) => ({ ...f, displayOrder: e.target.value }))
            }
          />
          <div className="flex flex-wrap gap-4">
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={catForm.isActive}
                onChange={(e) =>
                  setCatForm((f) => ({ ...f, isActive: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Active on public menu
            </label>
            <label className="inline-flex min-h-[40px] items-center gap-2 text-sm text-[#2A2A2A] cursor-pointer">
              <input
                type="checkbox"
                checked={catForm.isFeatured}
                onChange={(e) =>
                  setCatForm((f) => ({ ...f, isFeatured: e.target.checked }))
                }
                className="h-4 w-4 accent-[#A44A3F]"
              />
              Featured category
            </label>
          </div>
          <div className="flex justify-end gap-2 border-t border-[#E6DDD0] pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCatModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={catSaving}>
              {editingCat ? "Save Category" : "Create Category"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
