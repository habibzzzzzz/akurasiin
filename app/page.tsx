"use client";

import { useMemo, useState } from "react";

declare global {
  interface Window {
    loadJokulCheckout?: (paymentUrl: string) => void;
  }
}

function formatIdr(amount: number) {
  try {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `Rp ${amount}`;
  }
}

export default function Home() {
  const price = useMemo(() => {
    const n = Number(process.env.NEXT_PUBLIC_ORDER_PRICE_IDR ?? 20000);
    return Number.isFinite(n) && n > 0 ? n : 20000;
  }, []);

  const [customerName, setCustomerName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPay() {
    setError(null);

    const name = customerName.trim();
    const wa = whatsapp.trim();
    if (!name) return setError("Nama wajib diisi.");
    if (!wa) return setError("Nomor WhatsApp wajib diisi.");
    if (!file) return setError("File wajib dipilih.");

    setLoading(true);
    try {
      const orderId = crypto.randomUUID();

      const uploadFd = new FormData();
      uploadFd.append("orderId", orderId);
      uploadFd.append("file", file);

      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: uploadFd,
      });
      const uploadJson = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) {
        throw new Error(uploadJson?.error || "Upload gagal.");
      }

      const filePath = String(uploadJson.filePath ?? "");
      if (!filePath) throw new Error("Upload sukses tapi filePath kosong.");

      const checkoutRes = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: orderId,
          customer_name: name,
          whatsapp: wa,
          file_path: filePath,
        }),
      });
      const checkoutJson = await checkoutRes.json().catch(() => ({}));
      if (!checkoutRes.ok) {
        throw new Error(checkoutJson?.error || "Checkout gagal.");
      }

      const paymentUrl = String(checkoutJson.paymentUrl ?? "");
      if (!paymentUrl) throw new Error("Checkout sukses tapi paymentUrl kosong.");

      if (typeof window.loadJokulCheckout === "function") {
        window.loadJokulCheckout(paymentUrl);
      } else {
        window.location.href = paymentUrl;
      }
    } catch (e: any) {
      setError(e?.message || "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-12 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto w-full max-w-xl">
        <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-950">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">
              Jasa Cek Turnitin
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-300">
              Isi data → upload file → bayar via DOKU.
            </p>
          </div>

          <div className="mt-6 grid gap-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Nama</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama lengkap"
                className="h-11 rounded-xl border border-black/10 bg-white px-3 outline-none focus:ring-2 focus:ring-black/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:ring-white/10"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">Nomor WhatsApp</label>
              <input
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="Contoh: 62812xxxxxxx"
                inputMode="tel"
                className="h-11 rounded-xl border border-black/10 bg-white px-3 outline-none focus:ring-2 focus:ring-black/10 dark:border-white/10 dark:bg-zinc-950 dark:focus:ring-white/10"
              />
            </div>

            <div className="grid gap-2">
              <label className="text-sm font-medium">File</label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-black file:px-4 file:py-2 file:text-white hover:file:bg-zinc-800 dark:file:bg-white dark:file:text-black dark:hover:file:bg-zinc-200"
              />
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                File akan diupload ke Supabase Storage sebelum pembayaran.
              </p>
            </div>

            <div className="rounded-xl border border-black/10 bg-zinc-50 p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
              <div className="flex items-center justify-between">
                <span>Total</span>
                <span className="font-semibold">{formatIdr(price)}</span>
              </div>
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900/40 dark:bg-red-950/30 dark:text-red-200">
                {error}
              </div>
            ) : null}

            <button
              type="button"
              disabled={loading}
              onClick={onPay}
              className="h-11 rounded-xl bg-black px-4 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
            >
              {loading ? "Memproses..." : "Bayar"}
            </button>

            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Setelah pembayaran berhasil, admin akan cek manual Turnitin dan
              kirim hasil ke WhatsApp.
            </p>
          </div>
        </div>

        <div className="mt-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
          Admin dashboard: <span className="font-mono">/dashboard-admin</span>
        </div>
      </div>
    </div>
  );
}
