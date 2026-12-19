"use client";

import * as React from "react";
import { ImagePlus, Layers, Plus, Tag } from "lucide-react";
import {
  createBrandAction,
  createCategoryAction,
  createProductAction,
  createVariantAction,
  uploadProductImageAction,
  type CatalogueActionState,
} from "./actions";
import { Alert, Button, Field, Input, Modal, Select, Textarea } from "@platform/ui";

interface SimpleRef {
  id: string;
  name: string;
}

export function CatalogueAdminControls({
  brands,
  categories,
  products,
}: {
  brands: SimpleRef[];
  categories: SimpleRef[];
  products: SimpleRef[];
}) {
  const [modal, setModal] = React.useState<
    "brand" | "category" | "product" | "variant" | "image" | null
  >(null);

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

  return (
    <>
      <div className="flex flex-wrap gap-2">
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
        <Button variant="signal" size="sm" onClick={() => setModal("product")}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Product
        </Button>
      </div>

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
