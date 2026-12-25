# Device Product Render Asset Library

Place official, licensed, front-facing smartphone renders in this folder using the model-specific filenames defined in `packages/config/src/device-catalogue/`.

## Naming Convention

Each file matches its variant's `assetSlug` (lowercase kebab-case):

- `iphone-18-pro-max.webp`
- `iphone-18-pro.webp`
- `iphone-duo.webp`
- `iphone-17-pro-max.webp`
- `iphone-17-pro.webp`
- `iphone-17.webp`
- `iphone-air.webp`
- `iphone-17e.webp`
- `iphone-16-pro-max.webp`
- `samsung-s26-ultra.webp`
- `samsung-s25-ultra.webp`
- `samsung-a56.webp`
- `samsung-z-fold7.webp`
- `samsung-z-flip7.webp`

Accepted extensions (checked in priority order): `.webp`, `.avif`, `.png`, `.jpg`, `.jpeg`.

## Recommended Image Spec

- Front-facing official manufacturer render on a transparent background (`.webp` or `.png`).
- Portrait canvas `400 × 520 px` (`4:5` aspect ratio with consistent padding around the handset so cards align evenly).
- File size target: `< 60 KB` per `.webp` asset.

## Automatic Detection

The server resolver (`apps/web/src/features/device-catalogue/assets.ts`) checks this directory on request.

- If `<assetSlug>.webp` (or `.avif`/`.png`/`.jpg`) exists here, `/devices` automatically renders it with `loading="lazy"` and `object-contain`.
- If a file is missing, the UI displays a clearly labeled **Image pending** fallback card showing the brand, model name, release year, and internal Model ID — no broken image URLs, no repeated images, and no generic phone silhouettes.

Do not commit copyrighted third-party images scraped from other websites without written rights or a license.
