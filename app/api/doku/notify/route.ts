import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { dokuDigest, dokuSignature } from "@/lib/doku/signature";

export async function POST(request: Request) {
  const clientId = process.env.DOKU_CLIENT_ID;
  const secretKey = process.env.DOKU_SECRET_KEY;
  if (!clientId || !secretKey) {
    return new NextResponse("Missing DOKU credentials on server", { status: 500 });
  }

  const headerClientId = request.headers.get("client-id") ?? request.headers.get("Client-Id");
  const requestId = request.headers.get("request-id") ?? request.headers.get("Request-Id");
  const requestTimestamp =
    request.headers.get("request-timestamp") ?? request.headers.get("Request-Timestamp");
  const signatureHeader = request.headers.get("signature") ?? request.headers.get("Signature");

  const rawBody = await request.text();
  const requestTarget = new URL(request.url).pathname;
  const digest = dokuDigest(rawBody);

  const expectedSignature = dokuSignature({
    clientId: headerClientId || clientId,
    requestId: requestId || "",
    requestTimestamp: requestTimestamp || "",
    requestTarget,
    digest,
    secretKey,
  });

  if (!headerClientId || !requestId || !requestTimestamp || !signatureHeader) {
    return new NextResponse("Missing required signature headers", { status: 400 });
  }

  if (signatureHeader !== expectedSignature) {
    return new NextResponse("Invalid signature", { status: 400 });
  }

  let payload: any;
  try {
    payload = rawBody ? JSON.parse(rawBody) : null;
  } catch {
    return new NextResponse("Invalid JSON", { status: 400 });
  }

  const status = payload?.transaction?.status;
  const invoice = payload?.order?.invoice_number;

  if (status !== "SUCCESS" || typeof invoice !== "string") {
    // For DOKU Checkout, we ignore FAILED; we only update on SUCCESS.
    return new NextResponse("OK", { status: 200 });
  }

  const id = invoice.startsWith("INV-") ? invoice.slice(4) : null;
  if (!id) return new NextResponse("OK", { status: 200 });

  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("orders")
    .update({ payment_status: "berhasil", status: "diproses" })
    .eq("id", id);

  if (error) {
    return new NextResponse("DB update failed", { status: 500 });
  }

  return new NextResponse("OK", { status: 200 });
}

