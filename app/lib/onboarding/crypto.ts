import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import type { EmployeeProfile } from "./model";

export function onboardingKey(value = process.env.EMPLOYEE_ONBOARDING_KEY) {
  if (!value || !/^[A-Za-z0-9+/]{43}=$/.test(value)) return null;
  const key = Buffer.from(value, "base64");
  return key.length === 32 && key.toString("base64") === value ? key : null;
}

export function seal(key: Buffer, value: unknown, context: string) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, nonce);
  cipher.setAAD(Buffer.from(context));
  const ciphertext = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return ["v1", nonce.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function unseal<T>(key: Buffer, value: string, context: string): T {
  const [version, nonce, tag, ciphertext] = value.split(".");
  if (version !== "v1" || !nonce || !tag || !ciphertext) throw new Error("Invalid encrypted record");
  const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(nonce, "base64url"));
  decipher.setAAD(Buffer.from(context));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8")) as T;
}

export function identityKey(key: Buffer, employeeId: string, profile: EmployeeProfile) {
  const { legalName, personalNumber, address, postalCode, city } = profile;
  return createHmac("sha256", key)
    .update(JSON.stringify(["identity-v1", employeeId, legalName, personalNumber, address, postalCode, city]))
    .digest("hex");
}

export function contractDigest(text: string) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
