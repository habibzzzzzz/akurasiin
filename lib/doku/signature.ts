import crypto from "node:crypto";

export function dokuDigest(body: string) {
  return crypto.createHash("sha256").update(body).digest("base64");
}

export function dokuSignature(params: {
  clientId: string;
  requestId: string;
  requestTimestamp: string;
  requestTarget: string;
  digest?: string;
  secretKey: string;
}) {
  const lines = [
    `Client-Id:${params.clientId}`,
    `Request-Id:${params.requestId}`,
    `Request-Timestamp:${params.requestTimestamp}`,
    `Request-Target:${params.requestTarget}`,
  ];

  if (params.digest) {
    lines.push(`Digest:${params.digest}`);
  }

  const raw = lines.join("\n");
  const hmac = crypto
    .createHmac("sha256", params.secretKey)
    .update(raw)
    .digest("base64");

  return `HMACSHA256=${hmac}`;
}

