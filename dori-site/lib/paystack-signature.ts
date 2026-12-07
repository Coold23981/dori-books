import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyPaystackWebhook(rawBody: Uint8Array, signature: string | null, legacySignature: string | null,
  webhookSecret: string | undefined, secretKey: string | undefined): boolean {
  if (webhookSecret && signature) {
    let timestamp: string | undefined;
    const signatures: { kid: string; hex: string }[] = [];
    for (const part of signature.split(",")) {
      const split = part.indexOf("=");
      if (split < 0) continue;
      const key = part.slice(0, split).trim(), value = part.slice(split + 1).trim();
      if (key === "t") { if (timestamp !== undefined || !/^\d+$/.test(value)) return false; timestamp = value; }
      if (key === "v1") { const colon = value.indexOf(":"); if (colon > 0) signatures.push({ kid: value.slice(0, colon), hex: value.slice(colon + 1) }); }
    }
    if (!timestamp || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return false;
    const expected = createHmac("sha512", webhookSecret).update(timestamp).update(".").update(rawBody).digest();
    return signatures.some(({ kid, hex }) => kid.startsWith("whk_") && /^[0-9a-f]{128}$/.test(hex) && timingSafeEqual(expected, Buffer.from(hex, "hex")));
  }
  if (secretKey && legacySignature && /^[0-9a-f]{128}$/.test(legacySignature)) {
    const expected = createHmac("sha512", secretKey).update(rawBody).digest();
    return timingSafeEqual(expected, Buffer.from(legacySignature, "hex"));
  }
  return false;
}
