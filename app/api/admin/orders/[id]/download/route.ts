import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const bucket = process.env.SUPABASE_BUCKET ?? "orders";
  const supabase = createSupabaseServerClient();

  const order = await supabase
    .from("orders")
    .select("id, file_path")
    .eq("id", id)
    .maybeSingle();

  if (order.error) {
    return NextResponse.json(
      { error: "Database error", details: order.error.message },
      { status: 500 },
    );
  }
  if (!order.data?.file_path) {
    return NextResponse.json({ error: "Order/file not found" }, { status: 404 });
  }

  const expiresIn = Number(process.env.SIGNED_URL_EXPIRES_SECONDS ?? 600);
  const signed = await supabase.storage
    .from(bucket)
    .createSignedUrl(order.data.file_path, expiresIn);

  if (signed.error) {
    return NextResponse.json(
      { error: "Failed to create signed URL", details: signed.error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ url: signed.data.signedUrl });
}

