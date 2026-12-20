"use client";

import * as React from "react";
import type { BrandModelGroup } from "@platform/config";
import { Field, Input, Select } from "@platform/ui";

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
 * Scrollable two-step `<Select>` dropdown picker for Device Brand and Device Model.
 * Automatically updates the model list from the chosen brand with an optional custom fallback.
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

  function handleSelectBrandChange(value: string) {
    if (value === CUSTOM_BRAND_VALUE) {
      setIsCustomBrand(true);
      setIsCustomModel(true);
      commitBrand("");
      commitModel("");
      return;
    }

    setIsCustomBrand(false);
    setIsCustomModel(false);
    commitBrand(value);
    const nextGroup = catalog.find((g) => g.brandName === value);
    commitModel(nextGroup?.models[0] ?? "");
  }

  function handleSelectModelChange(value: string) {
    if (value === CUSTOM_MODEL_VALUE) {
      setIsCustomModel(true);
      commitModel("");
      return;
    }
    setIsCustomModel(false);
    commitModel(value);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {brandInputName ? <input type="hidden" name={brandInputName} value={activeBrand} /> : null}
      {modelInputName ? <input type="hidden" name={modelInputName} value={activeModel} /> : null}

      <div className="space-y-2">
        <Field label="Select Brand" htmlFor={`${idPrefix}-brand`} required>
          <Select
            id={`${idPrefix}-brand`}
            value={usingCustomBrand ? CUSTOM_BRAND_VALUE : matchedGroup?.brandName ?? ""}
            onChange={(e) => handleSelectBrandChange(e.target.value)}
            required
          >
            {catalog.map((group) => (
              <option key={group.brandName} value={group.brandName}>
                {group.brandName}
              </option>
            ))}
            <option value={CUSTOM_BRAND_VALUE}>Other Brand (Type Manually)</option>
          </Select>
        </Field>

        {usingCustomBrand ? (
          <Input
            id={`${idPrefix}-brand-custom`}
            value={activeBrand}
            onChange={(e) => commitBrand(e.target.value)}
            placeholder="Enter brand (e.g. Motorola, iQOO)"
            required
          />
        ) : null}
      </div>

      <div className="space-y-2">
        {!usingCustomBrand && modelsForBrand.length > 0 ? (
          <Field
            label={`Select Model${matchedGroup ? ` (${matchedGroup.brandName})` : ""}`}
            htmlFor={`${idPrefix}-model`}
            required
          >
            <Select
              id={`${idPrefix}-model`}
              value={usingCustomModel ? CUSTOM_MODEL_VALUE : activeModel}
              onChange={(e) => handleSelectModelChange(e.target.value)}
              required={!usingCustomModel}
            >
              <option value="" disabled>
                -- Choose {matchedGroup?.brandName} Model --
              </option>
              {modelsForBrand.map((modelOption) => (
                <option key={modelOption} value={modelOption}>
                  {modelOption}
                </option>
              ))}
              <option value={CUSTOM_MODEL_VALUE}>Other / Unlisted Model (Type Manually)</option>
            </Select>
          </Field>
        ) : null}

        {usingCustomModel || usingCustomBrand || modelsForBrand.length === 0 ? (
          <Field
            label={usingCustomBrand || modelsForBrand.length === 0 ? "Device Model" : "Custom Model Name"}
            htmlFor={`${idPrefix}-model-custom`}
            required
          >
            <Input
              id={`${idPrefix}-model-custom`}
              value={activeModel}
              onChange={(e) => commitModel(e.target.value)}
              placeholder="Enter exact model (e.g. iPhone X, Galaxy A54)"
              required
            />
          </Field>
        ) : null}
      </div>
    </div>
  );
}
