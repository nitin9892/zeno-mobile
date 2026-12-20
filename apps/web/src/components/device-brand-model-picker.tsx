"use client";

import * as React from "react";
import type { BrandModelGroup } from "@platform/config";
import { Input, cn } from "@platform/ui";

export interface DeviceBrandModelPickerProps {
  catalog: BrandModelGroup[];
  idPrefix: string;
  brand?: string;
  model?: string;
  defaultBrand?: string;
  defaultModel?: string;
  onBrandChange?: (brand: string) => void;
  onModelChange?: (model: string) => void;
  brandInputName?: string;
  modelInputName?: string;
  compact?: boolean;
}

const CUSTOM_BRAND_VALUE = "__other_brand__";
const CUSTOM_MODEL_VALUE = "__other_model__";

/**
 * Accessible two-step radio button selector for Device Brand and Device Model.
 * Renders real radio controls for all brands and models with an optional custom fallback.
 */
export function DeviceBrandModelPicker({
  catalog,
  idPrefix,
  brand,
  model,
  defaultBrand,
  defaultModel,
  onBrandChange,
  onModelChange,
  brandInputName,
  modelInputName,
  compact = false,
}: DeviceBrandModelPickerProps) {
  const initialBrand = brand ?? defaultBrand ?? catalog[0]?.brandName ?? "Apple";
  const initialModel = model ?? defaultModel ?? "";

  const [internalBrand, setInternalBrand] = React.useState(initialBrand);
  const [internalModel, setInternalModel] = React.useState(initialModel);
  const [isCustomBrand, setIsCustomBrand] = React.useState(
    Boolean(
      initialBrand &&
        initialBrand !== "Other" &&
        !catalog.some((g) => g.brandName.toLowerCase() === initialBrand.toLowerCase())
    )
  );
  const [isCustomModel, setIsCustomModel] = React.useState(false);

  const isControlledBrand = typeof onBrandChange === "function";
  const isControlledModel = typeof onModelChange === "function";

  const activeBrand = isControlledBrand ? (brand ?? "") : internalBrand;
  const activeModel = isControlledModel ? (model ?? "") : internalModel;

  function commitBrand(next: string) {
    if (!isControlledBrand) setInternalBrand(next);
    onBrandChange?.(next);
  }

  function commitModel(next: string) {
    if (!isControlledModel) setInternalModel(next);
    onModelChange?.(next);
  }

  const matchedGroup = catalog.find(
    (g) => g.brandName.toLowerCase() === activeBrand.trim().toLowerCase()
  );
  const modelsForBrand = matchedGroup?.models ?? [];

  const usingCustomBrand =
    isCustomBrand ||
    (!matchedGroup && activeBrand !== "" && activeBrand.trim().toLowerCase() !== "other");
  const usingCustomModel =
    isCustomModel ||
    usingCustomBrand ||
    (activeModel !== "" &&
      modelsForBrand.length > 0 &&
      !modelsForBrand.some((m) => m.toLowerCase() === activeModel.toLowerCase()));

  function handleSelectBrandRadio(groupName: string) {
    if (groupName === CUSTOM_BRAND_VALUE) {
      setIsCustomBrand(true);
      setIsCustomModel(true);
      commitBrand("");
      commitModel("");
      return;
    }

    setIsCustomBrand(false);
    setIsCustomModel(false);
    commitBrand(groupName);
    const nextGroup = catalog.find((g) => g.brandName === groupName);
    commitModel(nextGroup?.models[0] ?? "");
  }

  function handleSelectModelRadio(nextModel: string) {
    if (nextModel === CUSTOM_MODEL_VALUE) {
      setIsCustomModel(true);
      commitModel("");
      return;
    }
    setIsCustomModel(false);
    commitModel(nextModel);
  }

  const pillClass = compact ? "px-2.5 py-1.5 text-xs" : "px-3 py-2 text-xs sm:text-sm";

  return (
    <div className="space-y-4">
      {brandInputName ? <input type="hidden" name={brandInputName} value={activeBrand} /> : null}
      {modelInputName ? <input type="hidden" name={modelInputName} value={activeModel} /> : null}

      {/* Step 1: Select Brand Radio Group */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-[var(--text-secondary)]">
          Select Brand <span className="text-red-500">*</span>
        </legend>
        <div
          role="radiogroup"
          aria-label="Select Brand"
          className="flex flex-wrap gap-2"
        >
          {catalog.map((group) => {
            const checked = !usingCustomBrand && matchedGroup?.brandName === group.brandName;
            const inputId = `${idPrefix}-brand-${group.brandSlug}`;
            return (
              <label
                key={group.brandName}
                htmlFor={inputId}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-xl border font-medium transition-colors select-none",
                  pillClass,
                  checked
                    ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)] text-[var(--text-primary)] ring-1 ring-[var(--accent-signal)]"
                    : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
                )}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={`${idPrefix}-brand-choice`}
                  value={group.brandName}
                  checked={checked}
                  onChange={() => handleSelectBrandRadio(group.brandName)}
                  className="h-3.5 w-3.5 accent-[var(--accent-signal)] cursor-pointer"
                />
                <span>{group.brandName}</span>
              </label>
            );
          })}

          <label
            htmlFor={`${idPrefix}-brand-other`}
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-xl border font-medium transition-colors select-none",
              pillClass,
              usingCustomBrand
                ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)] text-[var(--text-primary)] ring-1 ring-[var(--accent-signal)]"
                : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
            )}
          >
            <input
              id={`${idPrefix}-brand-other`}
              type="radio"
              name={`${idPrefix}-brand-choice`}
              value={CUSTOM_BRAND_VALUE}
              checked={usingCustomBrand}
              onChange={() => handleSelectBrandRadio(CUSTOM_BRAND_VALUE)}
              className="h-3.5 w-3.5 accent-[var(--accent-signal)] cursor-pointer"
            />
            <span>Other Brand</span>
          </label>
        </div>

        {usingCustomBrand ? (
          <div className="pt-1">
            <Input
              id={`${idPrefix}-brand-custom`}
              value={activeBrand}
              onChange={(e) => commitBrand(e.target.value)}
              placeholder="Enter brand name (e.g. Motorola, iQOO)"
              required
            />
          </div>
        ) : null}
      </fieldset>

      {/* Step 2: Select Model Radio Group */}
      <fieldset className="space-y-2">
        <legend className="text-xs font-medium text-[var(--text-secondary)]">
          Select Model{matchedGroup ? ` (${matchedGroup.brandName})` : ""}{" "}
          <span className="text-red-500">*</span>
        </legend>

        {modelsForBrand.length > 0 && !usingCustomBrand ? (
          <div
            role="radiogroup"
            aria-label="Select Model"
            className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
          >
            {modelsForBrand.map((modelOption) => {
              const checked = !usingCustomModel && activeModel === modelOption;
              const slug = modelOption.toLowerCase().replace(/[^a-z0-9]+/g, "-");
              const inputId = `${idPrefix}-model-${slug}`;
              return (
                <label
                  key={modelOption}
                  htmlFor={inputId}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl border font-medium transition-colors select-none",
                    pillClass,
                    checked
                      ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)] text-[var(--text-primary)] ring-1 ring-[var(--accent-signal)]"
                      : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
                  )}
                >
                  <input
                    id={inputId}
                    type="radio"
                    name={`${idPrefix}-model-choice`}
                    value={modelOption}
                    checked={checked}
                    onChange={() => handleSelectModelRadio(modelOption)}
                    className="h-3.5 w-3.5 shrink-0 accent-[var(--accent-signal)] cursor-pointer"
                  />
                  <span className="truncate">{modelOption}</span>
                </label>
              );
            })}

            <label
              htmlFor={`${idPrefix}-model-other`}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-xl border font-medium transition-colors select-none",
                pillClass,
                usingCustomModel
                  ? "border-[var(--accent-signal)] bg-[var(--surface-ivory)] text-[var(--text-primary)] ring-1 ring-[var(--accent-signal)]"
                  : "border-[var(--border-default)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:border-[var(--accent-champagne)] hover:text-[var(--text-primary)]"
              )}
            >
              <input
                id={`${idPrefix}-model-other`}
                type="radio"
                name={`${idPrefix}-model-choice`}
                value={CUSTOM_MODEL_VALUE}
                checked={usingCustomModel}
                onChange={() => handleSelectModelRadio(CUSTOM_MODEL_VALUE)}
                className="h-3.5 w-3.5 shrink-0 accent-[var(--accent-signal)] cursor-pointer"
              />
              <span>Other Model</span>
            </label>
          </div>
        ) : null}

        {usingCustomModel || usingCustomBrand || modelsForBrand.length === 0 ? (
          <div className="pt-1">
            <Input
              id={`${idPrefix}-model-custom`}
              value={activeModel}
              onChange={(e) => commitModel(e.target.value)}
              placeholder="Enter exact device model (e.g. iPhone X, Galaxy A54)"
              required
            />
          </div>
        ) : null}
      </fieldset>
    </div>
  );
}
