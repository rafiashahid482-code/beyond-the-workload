import "server-only";
import { createHash } from "node:crypto";
import { env } from "./env";

/** One-way salted hash, used for rate limiting and the anonymous browser token. */
export function saltedHash(value: string, purpose: string) {
  return createHash("sha256").update(`${purpose}:${env.hashSalt}:${value}`).digest("hex");
}

export function clientIp(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
}
