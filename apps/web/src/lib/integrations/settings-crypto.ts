import "server-only";

import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";

function resolveMasterEncryptionKey(): Buffer {
  const raw =
    process.env.INTEGRATIONS_ENCRYPTION_KEY?.trim() ||
    process.env.TRACKING_TOKEN_SECRET?.trim() ||
    process.env.IMEI_HMAC_SECRET?.trim() ||
    "";

  if (raw.length < 16) {
    throw new Error(
      "Server integration encryption key is missing or shorter than 16 chars (configure INTEGRATIONS_ENCRYPTION_KEY or TRACKING_TOKEN_SECRET)."
    );
  }

  return createHash("sha256").update(`zeno-integrations-v1:${raw}`).digest();
}

export function maskSecretHint(secret?: string | null): string {
  const clean = (secret ?? "").trim();
  if (!clean) return "";
  if (clean.length <= 4) return "••••";
  return `••••${clean.slice(-4)}`;
}

export function encryptIntegrationSecrets(
  secrets: Record<string, string | undefined>
): string | null {
  const normalized: Record<string, string> = {};
  for (const [key, val] of Object.entries(secrets)) {
    const clean = (val ?? "").trim();
    if (clean) {
      normalized[key] = clean;
    }
  }
  if (Object.keys(normalized).length === 0) {
    return null;
  }

  const key = resolveMasterEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(normalized), "utf8");
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `v1:${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptIntegrationSecrets(
  payload?: string | null
): Record<string, string> {
  if (!payload || !payload.startsWith("v1:")) {
    return {};
  }

  const parts = payload.split(":");
  if (parts.length !== 4) {
    return {};
  }

  const [, ivHex, tagHex, cipherHex] = parts;
  if (!ivHex || !tagHex || !cipherHex) {
    return {};
  }

  const key = resolveMasterEncryptionKey();
  const decipher = createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherHex, "hex")),
    decipher.final(),
  ]);

  const parsed = JSON.parse(decrypted.toString("utf8")) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }

  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (typeof v === "string") {
      clean[k] = v;
    }
  }
  return clean;
}
