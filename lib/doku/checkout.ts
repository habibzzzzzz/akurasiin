import crypto from "node:crypto";
import { dokuDigest, dokuSignature } from "./signature";

function isoUtcNow() {
  // DOKU expects ISO8601 in UTC (ending with Z)
  return new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
}

export type DokuCheckoutCreatePaymentInput = {
  amount: number;
  invoiceNumber: string;
  customerName: string;
  customerPhone: string;
  callbackUrl?: string;
  callbackUrlCancel?: string;
  paymentDueDateMinutes?: number;
  paymentMethodTypes?: string[];
};

export type DokuCheckoutCreatePaymentResult = {
  paymentUrl: string;
  tokenId: string;
  invoiceNumber: string;
  raw: unknown;
};

export async function dokuCheckoutCreatePayment(
  input: DokuCheckoutCreatePaymentInput,
): Promise<DokuCheckoutCreatePaymentResult> {
  const clientId = process.env.DOKU_CLIENT_ID;
  const secretKey = process.env.DOKU_SECRET_KEY;
  const baseUrl = process.env.DOKU_BASE_URL ?? "https://api-sandbox.doku.com";

  if (!clientId || !secretKey) {
    throw new Error("Missing DOKU_CLIENT_ID or DOKU_SECRET_KEY");
  }

  const requestTarget = "/checkout/v1/payment";
  const requestId = crypto.randomUUID();
  const requestTimestamp = isoUtcNow();

  const bodyObj: Record<string, unknown> = {
    order: {
      amount: input.amount,
      invoice_number: input.invoiceNumber,
      ...(input.callbackUrl ? { callback_url: input.callbackUrl } : {}),
      ...(input.callbackUrlCancel
        ? { callback_url_cancel: input.callbackUrlCancel }
        : {}),
    },
    payment: {
      payment_due_date: input.paymentDueDateMinutes ?? 60,
      ...(input.paymentMethodTypes?.length
        ? { payment_method_types: input.paymentMethodTypes }
        : {}),
    },
    customer: {
      name: input.customerName,
      phone: input.customerPhone,
    },
  };

  const body = JSON.stringify(bodyObj);
  const digest = dokuDigest(body);
  const signature = dokuSignature({
    clientId,
    requestId,
    requestTimestamp,
    requestTarget,
    digest,
    secretKey,
  });

  const res = await fetch(`${baseUrl}${requestTarget}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Client-Id": clientId,
      "Request-Id": requestId,
      "Request-Timestamp": requestTimestamp,
      Signature: signature,
    },
    body,
    cache: "no-store",
  });

  const json = (await res.json().catch(() => null)) as any;
  if (!res.ok) {
    throw new Error(
      `DOKU create payment failed (${res.status}): ${JSON.stringify(json)}`,
    );
  }

  const paymentUrl = json?.response?.payment?.url;
  const tokenId = json?.response?.payment?.token_id;
  const invoiceNumber = json?.response?.order?.invoice_number;

  if (!paymentUrl || !tokenId || !invoiceNumber) {
    throw new Error(`Unexpected DOKU response: ${JSON.stringify(json)}`);
  }

  return { paymentUrl, tokenId, invoiceNumber, raw: json };
}

