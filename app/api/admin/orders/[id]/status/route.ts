import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const supabase = createSupabaseServerClient();

  let body: { status?: string };
  try {
    body = (await request.json()) as { status?: string };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const status = String(body.status ?? "").trim();
  const allowed = new Set(["pending", "diproses", "selesai"]);
  if (!allowed.has(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const { error } = await supabase.from("orders").update({ status }).eq("id", id);
  if (error) {
    return NextResponse.json(
      { error: "Failed to update status", details: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}

