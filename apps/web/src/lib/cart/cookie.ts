import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { FulfillmentType } from "@platform/types";

export const CART_COOKIE_NAME = "platform_cart";

export interface CartCookieLine {
  variantId: string;
  deviceUnitId?: string;
  dealId?: string;
  quantity: number;
}

export interface CartCookiePayload {
  branchId?: string;
  fulfillmentType: FulfillmentType;
  items: CartCookieLine[];
}

const EMPTY_CART: CartCookiePayload = {
  fulfillmentType: "pickup",
  items: [],
};

function getCartSecret(): string {
  const secret = process.env.TRACKING_TOKEN_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("Missing TRACKING_TOKEN_SECRET server configuration");
  }
  return secret;
}

function signPayload(encodedJson: string): string {
  return createHmac("sha256", getCartSecret()).update(encodedJson).digest("base64url");
}

function verifyToken(token: string): CartCookiePayload | null {
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;
  const encoded = token.slice(0, dotIndex);
  const sig = token.slice(dotIndex + 1);
  if (!encoded || !sig) return null;

  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Partial<CartCookiePayload>;
    const fulfillmentType: FulfillmentType =
      parsed.fulfillmentType === "delivery" ? "delivery" : "pickup";
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter(
            (x): x is CartCookieLine =>
              Boolean(x) &&
              typeof x.variantId === "string" &&
              typeof x.quantity === "number" &&
              Number.isInteger(x.quantity) &&
              x.quantity > 0 &&
              x.quantity <= 20
          )
          .slice(0, 25)
      : [];

    return {
      branchId: typeof parsed.branchId === "string" ? parsed.branchId : undefined,
      fulfillmentType,
      items: items.map((x) => ({
        variantId: x.variantId,
        deviceUnitId: typeof x.deviceUnitId === "string" ? x.deviceUnitId : undefined,
        dealId: typeof x.dealId === "string" ? x.dealId : undefined,
        quantity: x.quantity,
      })),
    };
  } catch {
    return null;
  }
}

export async function readCartCookie(): Promise<CartCookiePayload> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE_NAME)?.value;
  if (!raw) return EMPTY_CART;
  return verifyToken(raw) ?? EMPTY_CART;
}

export async function writeCartCookie(payload: CartCookiePayload): Promise<void> {
  const normalized: CartCookiePayload = {
    branchId: payload.branchId,
    fulfillmentType: payload.fulfillmentType === "delivery" ? "delivery" : "pickup",
    items: payload.items.slice(0, 25),
  };
  const encoded = Buffer.from(JSON.stringify(normalized), "utf8").toString("base64url");
  const signed = `${encoded}.${signPayload(encoded)}`;

  const store = await cookies();
  store.set(CART_COOKIE_NAME, signed, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
}

export async function clearCartCookie(): Promise<void> {
  const store = await cookies();
  store.delete(CART_COOKIE_NAME);
}
