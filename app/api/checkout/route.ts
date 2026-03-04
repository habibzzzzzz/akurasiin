import { NextResponse } from "next/server";
import { dokuCheckoutCreatePayment } from "@/lib/doku/checkout";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type CheckoutRequestBody = {
  id: string;
  customer_name: string;
  whatsapp: string;
  file_path: string;
  amount?: number;
};

function parseAmount(input: unknown) {
  if (typeof input === "number" && Number.isFinite(input) && input > 0) return input;
  if (typeof input === "string" && input.trim() !== "") {
    const n = Number(input);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return null;
}

export async function POST(request: Request) {
  const supabase = createSupabaseServerClient();

  let body: CheckoutRequestBody;
  try {
    body = (await request.json()) as CheckoutRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const id = String(body.id ?? "").trim();
  const customer_name = String(body.customer_name ?? "").trim();
  const whatsapp = String(body.whatsapp ?? "").trim();
  const file_path = String(body.file_path ?? "").trim();

  if (!id || !customer_name || !whatsapp || !file_path) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const defaultAmount = Number(process.env.ORDER_PRICE_IDR ?? 0);
  const amount = parseAmount(body.amount) ?? (defaultAmount > 0 ? defaultAmount : 20000);

  const existing = await supabase
    .from("orders")
    .select("id, midtrans_id, payment_status")
    .eq("id", id)
    .maybeSingle();

  if (existing.error) {
    return NextResponse.json(
      { error: "Database error", details: existing.error.message },
      { status: 500 },
    );
  }

  if (existing.data?.midtrans_id) {
    return NextResponse.json(
      { error: "Payment already initiated for this order" },
      { status: 409 },
    );
  }

  const insert = await supabase.from("orders").insert({
    id,
    customer_name,
    whatsapp,
    file_path,
    status: "pending",
    payment_status: "pending",
  });

  if (insert.error) {
    return NextResponse.json(
      { error: "Failed to create order", details: insert.error.message },
      { status: 500 },
    );
  }

  const baseUrl =
    process.env.APP_BASE_URL?.replace(/\/$/, "") ?? new URL(request.url).origin;
  const invoiceNumber = `INV-${id}`;

  const payment = await dokuCheckoutCreatePayment({
    amount,
    invoiceNumber,
    customerName: customer_name,
    customerPhone: whatsapp,
    callbackUrl: `${baseUrl}/thanks?invoice=${encodeURIComponent(invoiceNumber)}`,
    callbackUrlCancel: `${baseUrl}/?cancel=1`,
    paymentDueDateMinutes: Number(process.env.DOKU_PAYMENT_DUE_MINUTES ?? 60),
  });

  const update = await supabase
    .from("orders")
    .update({ midtrans_id: payment.tokenId })
    .eq("id", id);

  if (update.error) {
    return NextResponse.json(
      {
        error: "Order created but failed to save payment token",
        details: update.error.message,
        paymentUrl: payment.paymentUrl,
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    paymentUrl: payment.paymentUrl,
    tokenId: payment.tokenId,
    invoiceNumber: payment.invoiceNumber,
  });
}

