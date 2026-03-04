import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export async function POST(request: Request) {
  const bucket = process.env.SUPABASE_BUCKET ?? "orders";
  const supabase = createSupabaseServerClient();

  const formData = await request.formData();
  const orderId = String(formData.get("orderId") ?? "");
  const file = formData.get("file");

  if (!orderId || orderId.length < 10) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "File is required" }, { status: 400 });
  }
  if (file.size <= 0) {
    return NextResponse.json({ error: "Empty file" }, { status: 400 });
  }

  const safeName = sanitizeFilename(file.name || "upload");
  const filePath = `${orderId}/${Date.now()}-${safeName}`;
  const bytes = Buffer.from(await file.arrayBuffer());

  const { error } = await supabase.storage.from(bucket).upload(filePath, bytes, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });

  if (error) {
    return NextResponse.json(
      { error: "Upload failed", details: error.message },
      { status: 500 },
    );
  }

  return NextResponse.json({ filePath });
}

