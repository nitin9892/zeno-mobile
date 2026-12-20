"use client";

import * as React from "react";
import { Camera, ImagePlus, Layers, Plus, Settings2, Tag, X } from "lucide-react";
import type { BrandModelGroup } from "@platform/config";
import {
  createBrandAction,
  createCategoryAction,
  createProductAction,
  createVariantAction,
  quickAddPhoneAction,
  uploadProductImageAction,
  type CatalogueActionState,
} from "./actions";
import { Alert, Button, Field, Input, Modal, Select, Textarea } from "@platform/ui";

interface SimpleRef {
  id: string;
  name: string;
}

interface BranchOption {
  id: string;
  code: string;
  name: string;
  city: string;
  is_warehouse: boolean;
}

interface PhotoItem {
  id: string;
  file: File;
  previewUrl: string;
}

async function compressPhotoForMobile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 700 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob || blob.size >= file.size) {
            resolve(file);
            return;
          }
          const nextName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
          resolve(new File([blob], nextName, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export function CatalogueAdminControls({
  brands,
  categories,
  products,
  branches = [],
  deviceCatalog = [],
}: {
  brands: SimpleRef[];
  categories: SimpleRef[];
  products: SimpleRef[];
  branches?: BranchOption[];
  deviceCatalog?: BrandModelGroup[];
}) {
  const [modal, setModal] = React.useState<
    "quick" | "brand" | "category" | "product" | "variant" | "image" | null
  >(null);
  const [showAdvanced, setShowAdvanced] = React.useState(false);

  // Quick Add Phone State
  const [quickBrandId, setQuickBrandId] = React.useState(brands[0]?.id ?? "");
  const [quickModelChoice, setQuickModelChoice] = React.useState("");
  const [quickCustomModel, setQuickCustomModel] = React.useState("");
  const [quickCondition, setQuickCondition] = React.useState<"pre_owned" | "new" | "refurbished">(
    "pre_owned"
  );
  const [quickPrice, setQuickPrice] = React.useState("");
  const [quickMrp, setQuickMrp] = React.useState("");
  const [quickStorage, setQuickStorage] = React.useState("128GB");
  const [quickRam, setQuickRam] = React.useState("");
  const [quickColor, setQuickColor] = React.useState("");
  const [quickBattery, setQuickBattery] = React.useState("");
  const [quickSpecsNote, setQuickSpecsNote] = React.useState("");
  const [quickRemark, setQuickRemark] = React.useState("");
  const [quickBranchId, setQuickBranchId] = React.useState(branches[0]?.id ?? "");
  const [quickQty, setQuickQty] = React.useState("1");
  const [quickWarranty, setQuickWarranty] = React.useState("6");
  const [photos, setPhotos] = React.useState<PhotoItem[]>([]);
  const [quickState, setQuickState] = React.useState<CatalogueActionState>({});
  const [quickPending, startQuickTransition] = React.useTransition();
  const photoInputRef = React.useRef<HTMLInputElement>(null);

  const selectedBrandName = brands.find((b) => b.id === quickBrandId)?.name ?? "";
  const brandModels = React.useMemo(() => {
    const group = deviceCatalog.find(
      (g) => g.brandName.toLowerCase() === selectedBrandName.toLowerCase()
    );
    return group?.models ?? [];
  }, [deviceCatalog, selectedBrandName]);

  const effectiveQuickModelChoice =
    quickModelChoice === "__custom__" || brandModels.includes(quickModelChoice)
      ? quickModelChoice
      : (brandModels[0] ?? "__custom__");

  const photosRef = React.useRef<PhotoItem[]>([]);

  React.useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  React.useEffect(() => {
    return () => {
      for (const p of photosRef.current) {
        URL.revokeObjectURL(p.previewUrl);
      }
    };
  }, []);

  function handleQuickBrandChange(nextBrandId: string) {
    setQuickBrandId(nextBrandId);
    const nextBrandName = brands.find((b) => b.id === nextBrandId)?.name ?? "";
    const nextGroup = deviceCatalog.find(
      (g) => g.brandName.toLowerCase() === nextBrandName.toLowerCase()
    );
    setQuickModelChoice(nextGroup?.models[0] ?? "__custom__");
  }

  const [brandState, brandAction, brandPending] = React.useActionState<CatalogueActionState, FormData>(
    createBrandAction,
    {}
  );
  const [catState, catAction, catPending] = React.useActionState<CatalogueActionState, FormData>(
    createCategoryAction,
    {}
  );
  const [prodState, prodAction, prodPending] = React.useActionState<CatalogueActionState, FormData>(
    createProductAction,
    {}
  );
  const [varState, varAction, varPending] = React.useActionState<CatalogueActionState, FormData>(
    createVariantAction,
    {}
  );
  const [imgState, imgAction, imgPending] = React.useActionState<CatalogueActionState, FormData>(
    uploadProductImageAction,
    {}
  );

  async function handleSelectPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remainingSlots = Math.max(0, 6 - photos.length);
    const picked = files.slice(0, remainingSlots);
    const compressed = await Promise.all(picked.map((f) => compressPhotoForMobile(f)));
    const nextItems: PhotoItem[] = compressed.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));
    setPhotos((prev) => [...prev, ...nextItems]);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

  function removePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((p) => p.id !== id);
    });
  }

  function handleQuickSubmit(e: React.FormEvent) {
    e.preventDefault();
    setQuickState({});
    const resolvedModel =
      effectiveQuickModelChoice === "__custom__"
        ? quickCustomModel.trim()
        : effectiveQuickModelChoice.trim();

    if (!resolvedModel) {
      setQuickState({ error: "Please choose or type a phone model name." });
      return;
    }

    startQuickTransition(async () => {
      const fd = new FormData();
      fd.set("brandId", quickBrandId);
      fd.set("modelName", resolvedModel);
      fd.set("conditionType", quickCondition);
      fd.set("sellingPriceRupees", quickPrice);
      if (quickMrp.trim()) fd.set("mrpRupees", quickMrp.trim());
      if (quickStorage) fd.set("storageLabel", quickStorage);
      if (quickRam) fd.set("ramLabel", quickRam);
      if (quickColor.trim()) fd.set("colorName", quickColor.trim());
      if (quickBattery.trim()) fd.set("batteryHealth", quickBattery.trim());
      if (quickSpecsNote.trim()) fd.set("specsNote", quickSpecsNote.trim());
      if (quickRemark.trim()) fd.set("remark", quickRemark.trim());
      if (quickBranchId) fd.set("branchId", quickBranchId);
      fd.set("quantity", quickQty || "1");
      fd.set("warrantyMonths", quickWarranty || "6");
      fd.set("isFeatured", "on");

      for (const p of photos) {
        fd.append("photos", p.file);
      }

      const res = await quickAddPhoneAction({}, fd);
      setQuickState(res);
      if (res.success) {
        for (const p of photos) {
          URL.revokeObjectURL(p.previewUrl);
        }
        setQuickPrice("");
        setQuickMrp("");
        setQuickColor("");
        setQuickBattery("");
        setQuickSpecsNote("");
        setQuickRemark("");
        setQuickCustomModel("");
        setPhotos([]);
      }
    });
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="signal"
          size="md"
          onClick={() => {
            setQuickState({});
            setModal("quick");
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Phone
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
        >
          <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
          More Options
        </Button>

        {showAdvanced ? (
          <>
            <Button variant="outline" size="sm" onClick={() => setModal("brand")}>
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              New Brand
            </Button>
            <Button variant="outline" size="sm" onClick={() => setModal("category")}>
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              New Category
            </Button>
            <Button variant="outline" size="sm" onClick={() => setModal("image")}>
              <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
              Upload Photo
            </Button>
            <Button variant="outline" size="sm" onClick={() => setModal("variant")}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Variant
            </Button>
            <Button variant="outline" size="sm" onClick={() => setModal("product")}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Full Product Form
            </Button>
          </>
        ) : null}
      </div>

      {/* Simple 1-Step Phone Listing Modal */}
      <Modal
        open={modal === "quick"}
        onClose={() => setModal(null)}
        title="Add Phone in 1 Step"
        description="Upload photos, enter price, pick specs, and add your remark — publishes straight to the Store."
        className="max-w-xl"
      >
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          {quickState.error ? <Alert variant="danger">{quickState.error}</Alert> : null}
          {quickState.success ? <Alert variant="success">{quickState.success}</Alert> : null}

          {/* 1. Photos */}
          <div className="space-y-2">
            <span className="block text-xs font-medium tracking-wide text-[var(--text-secondary)]">
              1. Phone Photos (Camera / Gallery · Max 6)
            </span>
            <label
              htmlFor="qp-photos"
              className="flex min-h-[56px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--accent-champagne)]/60 bg-[var(--surface-elevated)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:border-[#f97316]"
            >
              <Camera className="h-4 w-4 text-[#f97316]" aria-hidden="true" />
              <span>{photos.length > 0 ? `Add More Photos (${photos.length}/6)` : "Tap to Select Phone Photos"}</span>
            </label>
            <input
              ref={photoInputRef}
              id="qp-photos"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              onChange={handleSelectPhotos}
              className="sr-only"
            />
            {photos.length > 0 ? (
              <div className="grid grid-cols-3 gap-2 pt-1 sm:grid-cols-6">
                {photos.map((item, idx) => (
                  <div
                    key={item.id}
                    className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-black/30"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.previewUrl}
                      alt={`Phone preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 ? (
                      <span className="absolute bottom-1 left-1 rounded bg-[#f97316] px-1.5 py-0.5 text-[9px] font-bold text-white uppercase">
                        Cover
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => removePhoto(item.id)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-600 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* 2. Phone & Price */}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Brand" htmlFor="qp-brand" required>
              <Select
                id="qp-brand"
                value={quickBrandId}
                onChange={(e) => handleQuickBrandChange(e.target.value)}
                required
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Model" htmlFor="qp-model" required>
              <Select
                id="qp-model"
                value={effectiveQuickModelChoice}
                onChange={(e) => setQuickModelChoice(e.target.value)}
              >
                {brandModels.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
                <option value="__custom__">Other / Type Custom Model...</option>
              </Select>
            </Field>
          </div>

          {effectiveQuickModelChoice === "__custom__" ? (
            <Field label="Type Phone Model Name" htmlFor="qp-custom-model" required>
              <Input
                id="qp-custom-model"
                value={quickCustomModel}
                onChange={(e) => setQuickCustomModel(e.target.value)}
                placeholder="e.g. iPhone 15 Pro Max"
                required
              />
            </Field>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="2. Price (₹)" htmlFor="qp-price" required>
              <Input
                id="qp-price"
                inputMode="numeric"
                value={quickPrice}
                onChange={(e) => setQuickPrice(e.target.value)}
                placeholder="e.g. 42999"
                required
              />
            </Field>
            <Field label="MRP / Cut Price (₹)" htmlFor="qp-mrp" hint="Optional">
              <Input
                id="qp-mrp"
                inputMode="numeric"
                value={quickMrp}
                onChange={(e) => setQuickMrp(e.target.value)}
                placeholder="e.g. 69900"
              />
            </Field>
            <Field label="Condition" htmlFor="qp-cond">
              <Select
                id="qp-cond"
                value={quickCondition}
                onChange={(e) => {
                  const val = e.target.value as "pre_owned" | "new" | "refurbished";
                  setQuickCondition(val);
                  setQuickWarranty(val === "new" ? "12" : "6");
                }}
              >
                <option value="pre_owned">Pre-Owned</option>
                <option value="new">Brand New Sealed</option>
                <option value="refurbished">Certified Refurbished</option>
              </Select>
            </Field>
          </div>

          {/* 3. Specs & Branch */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Field label="3. Storage" htmlFor="qp-storage">
              <Select
                id="qp-storage"
                value={quickStorage}
                onChange={(e) => setQuickStorage(e.target.value)}
              >
                <option value="">Not specified</option>
                <option value="64GB">64GB</option>
                <option value="128GB">128GB</option>
                <option value="256GB">256GB</option>
                <option value="512GB">512GB</option>
                <option value="1TB">1TB</option>
              </Select>
            </Field>

            <Field label="RAM" htmlFor="qp-ram">
              <Select
                id="qp-ram"
                value={quickRam}
                onChange={(e) => setQuickRam(e.target.value)}
              >
                <option value="">Optional</option>
                <option value="4GB">4GB</option>
                <option value="6GB">6GB</option>
                <option value="8GB">8GB</option>
                <option value="12GB">12GB</option>
                <option value="16GB">16GB</option>
              </Select>
            </Field>

            <Field label="Color" htmlFor="qp-color">
              <Input
                id="qp-color"
                value={quickColor}
                onChange={(e) => setQuickColor(e.target.value)}
                placeholder="e.g. Black"
              />
            </Field>

            <Field label="Battery %" htmlFor="qp-bat">
              <Input
                id="qp-bat"
                value={quickBattery}
                onChange={(e) => setQuickBattery(e.target.value)}
                placeholder="e.g. 89%"
              />
            </Field>
          </div>

          <Field label="Specs Summary (Optional)" htmlFor="qp-specs">
            <Input
              id="qp-specs"
              value={quickSpecsNote}
              onChange={(e) => setQuickSpecsNote(e.target.value)}
              placeholder="e.g. 6.1 OLED, Dual SIM 5G, Face ID working 100%"
            />
          </Field>

          {branches.length > 0 ? (
            <div className="grid grid-cols-3 gap-3">
              <Field label="Shop / Branch Stock" htmlFor="qp-branch" className="col-span-2">
                <Select
                  id="qp-branch"
                  value={quickBranchId}
                  onChange={(e) => setQuickBranchId(e.target.value)}
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Qty" htmlFor="qp-qty">
                <Input
                  id="qp-qty"
                  type="number"
                  min={1}
                  max={50}
                  value={quickQty}
                  onChange={(e) => setQuickQty(e.target.value)}
                />
              </Field>
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Warranty" htmlFor="qp-war">
              <Select
                id="qp-war"
                value={quickWarranty}
                onChange={(e) => setQuickWarranty(e.target.value)}
              >
                <option value="0">No Warranty</option>
                <option value="3">3 Months</option>
                <option value="6">6 Months</option>
                <option value="12">12 Months</option>
              </Select>
            </Field>

            <Field label="4. Remark" htmlFor="qp-remark" className="sm:col-span-2">
              <Textarea
                id="qp-remark"
                rows={2}
                value={quickRemark}
                onChange={(e) => setQuickRemark(e.target.value)}
                placeholder="Box & cable included, minor scratch, ready at Borivali counter..."
              />
            </Field>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-3">
            <Button type="button" variant="ghost" onClick={() => setModal(null)}>
              Close
            </Button>
            <Button type="submit" variant="signal" size="lg" loading={quickPending}>
              {quickPending ? "Publishing..." : "Publish Phone Live"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "brand"} onClose={() => setModal(null)} title="Add Brand">
        <form action={brandAction} className="space-y-4">
          {brandState.error ? <Alert variant="danger">{brandState.error}</Alert> : null}
          {brandState.success ? <Alert variant="success">{brandState.success}</Alert> : null}
          <Field label="Brand Name" htmlFor="brand-name" required>
            <Input id="brand-name" name="name" placeholder="Google" required />
          </Field>
          <Field label="Slug" htmlFor="brand-slug" required>
            <Input id="brand-slug" name="slug" placeholder="google" required />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={brandPending}>Save Brand</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "category"} onClose={() => setModal(null)} title="Add Category">
        <form action={catAction} className="space-y-4">
          {catState.error ? <Alert variant="danger">{catState.error}</Alert> : null}
          {catState.success ? <Alert variant="success">{catState.success}</Alert> : null}
          <Field label="Category Name" htmlFor="cat-name" required>
            <Input id="cat-name" name="name" placeholder="Smartwatches" required />
          </Field>
          <Field label="Slug" htmlFor="cat-slug" required>
            <Input id="cat-slug" name="slug" placeholder="smartwatches" required />
          </Field>
          <Field label="Sort Order" htmlFor="cat-sort">
            <Input id="cat-sort" name="sortOrder" type="number" defaultValue="10" />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={catPending}>Save Category</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "product"} onClose={() => setModal(null)} title="Create Catalogue Product" className="max-w-2xl">
        <form action={prodAction} className="space-y-4">
          {prodState.error ? <Alert variant="danger">{prodState.error}</Alert> : null}
          {prodState.success ? <Alert variant="success">{prodState.success}</Alert> : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Brand" htmlFor="prod-brand" required>
              <Select id="prod-brand" name="brandId" required>
                {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </Field>
            <Field label="Category" htmlFor="prod-cat" required>
              <Select id="prod-cat" name="categoryId" required>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Model Name" htmlFor="prod-name" required>
              <Input id="prod-name" name="name" placeholder="Pixel 9 Pro" required />
            </Field>
            <Field label="URL Slug" htmlFor="prod-slug" required>
              <Input id="prod-slug" name="slug" placeholder="pixel-9-pro" required />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Product Type" htmlFor="prod-type" required>
              <Select id="prod-type" name="productType" defaultValue="smartphone">
                <option value="smartphone">Smartphone</option>
                <option value="accessory">Accessory</option>
                <option value="tablet">Tablet</option>
                <option value="audio">Audio</option>
                <option value="wearable">Wearable</option>
              </Select>
            </Field>
            <Field label="Model Code" htmlFor="prod-code">
              <Input id="prod-code" name="modelCode" placeholder="GEC77" />
            </Field>
          </div>
          <Field label="Short Summary" htmlFor="prod-sum">
            <Input id="prod-sum" name="shortSummary" placeholder="6.3-inch Super Actua OLED, Tensor G4" />
          </Field>
          <Field label="Description" htmlFor="prod-desc">
            <Textarea id="prod-desc" name="description" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Display Spec" htmlFor="prod-disp"><Input id="prod-disp" name="displaySpec" /></Field>
            <Field label="Chip Spec" htmlFor="prod-chip"><Input id="prod-chip" name="chipSpec" /></Field>
            <Field label="Camera Spec" htmlFor="prod-cam"><Input id="prod-cam" name="cameraSpec" /></Field>
            <Field label="Battery Spec" htmlFor="prod-bat"><Input id="prod-bat" name="batterySpec" /></Field>
          </div>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" name="isFeatured" />
            <span>Feature on Homepage</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={prodPending}>Create Product</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "variant"} onClose={() => setModal(null)} title="Add Product Variant" className="max-w-2xl">
        <form action={varAction} className="space-y-4">
          {varState.error ? <Alert variant="danger">{varState.error}</Alert> : null}
          {varState.success ? <Alert variant="success">{varState.success}</Alert> : null}
          <Field label="Product" htmlFor="var-product" required>
            <Select id="var-product" name="productId" required>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SKU" htmlFor="var-sku" required>
              <Input id="var-sku" name="sku" placeholder="GOO-PX9P-256-OBS-NEW" required />
            </Field>
            <Field label="Display Title" htmlFor="var-title" required>
              <Input id="var-title" name="title" placeholder="256GB · Obsidian · New" required />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Condition" htmlFor="var-cond" required>
              <Select id="var-cond" name="conditionType" defaultValue="new">
                <option value="new">New</option>
                <option value="refurbished">Refurbished</option>
                <option value="pre_owned">Pre-Owned</option>
              </Select>
            </Field>
            <Field label="Storage" htmlFor="var-stor">
              <Input id="var-stor" name="storageLabel" placeholder="256GB" />
            </Field>
            <Field label="Color Name" htmlFor="var-col">
              <Input id="var-col" name="colorName" placeholder="Obsidian" />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="MRP (₹)" htmlFor="var-mrp" required>
              <Input id="var-mrp" name="mrpRupees" placeholder="109999" required />
            </Field>
            <Field label="Selling Price (₹)" htmlFor="var-price" required>
              <Input id="var-price" name="sellingPriceRupees" placeholder="99999" required />
            </Field>
            <Field label="Warranty (Months)" htmlFor="var-war">
              <Input id="var-war" name="warrantyMonths" type="number" defaultValue="12" />
            </Field>
          </div>
          <div className="flex flex-wrap gap-4 text-xs">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isSerialized" defaultChecked />
              <span>Serialized IMEI Handset</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" name="isMarginScheme" />
              <span>Pre-Owned GST Margin Scheme</span>
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={varPending}>Save Variant</Button>
          </div>
        </form>
      </Modal>

      <Modal open={modal === "image"} onClose={() => setModal(null)} title="Upload Catalogue Photograph">
        <form action={imgAction} className="space-y-4">
          {imgState.error ? <Alert variant="danger">{imgState.error}</Alert> : null}
          {imgState.success ? <Alert variant="success">{imgState.success}</Alert> : null}
          <Field label="Product" htmlFor="img-product" required>
            <Select id="img-product" name="productId" required>
              {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field label="Image File (JPEG/PNG/WebP, max 5MB)" htmlFor="img-file" required>
            <Input id="img-file" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required />
          </Field>
          <Field label="Alt Text" htmlFor="img-alt" required>
            <Input id="img-alt" name="altText" placeholder="iPhone 15 Black front and rear view" required />
          </Field>
          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input type="checkbox" name="isPrimary" defaultChecked />
            <span>Primary Storefront Image</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModal(null)}>Close</Button>
            <Button type="submit" variant="primary" loading={imgPending}>Upload Photo</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
