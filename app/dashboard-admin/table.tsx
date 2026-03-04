"use client";

import { useMemo, useState } from "react";

type OrderRow = {
  id: string;
  created_at: string | null;
  customer_name: string | null;
  whatsapp: string | null;
  file_path: string | null;
  status: string | null;
  payment_status: string | null;
  midtrans_id: string | null;
};

export default function AdminTable({ orders }: { orders: OrderRow[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const sorted = useMemo(() => orders, [orders]);

  async function download(id: string) {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}/download`, {
        method: "GET",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed");
      window.open(json.url, "_blank", "noopener,noreferrer");
    } finally {
      setBusyId(null);
    }
  }

  async function updateStatus(id: string, status: "diproses" | "selesai") {
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/orders/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error || "Failed");
      window.location.reload();
    } finally {
      setBusyId(null);
    }
  }

  if (!sorted.length) {
    return (
      <div className="rounded-xl border border-black/10 bg-white p-6 text-sm text-zinc-600 dark:border-white/10 dark:bg-zinc-950 dark:text-zinc-300">
        Belum ada order yang payment-nya berhasil.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-black/10 bg-white dark:border-white/10 dark:bg-zinc-950">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-black/10 bg-zinc-50 text-zinc-700 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-200">
          <tr>
            <th className="px-4 py-3 font-medium">Waktu</th>
            <th className="px-4 py-3 font-medium">Nama</th>
            <th className="px-4 py-3 font-medium">WA</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Aksi</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((o) => (
            <tr
              key={o.id}
              className="border-b border-black/5 last:border-b-0 dark:border-white/5"
            >
              <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                {o.created_at ? new Date(o.created_at).toLocaleString() : "-"}
              </td>
              <td className="px-4 py-3">{o.customer_name ?? "-"}</td>
              <td className="px-4 py-3">{o.whatsapp ?? "-"}</td>
              <td className="px-4 py-3">
                <span className="rounded-full border border-black/10 px-2 py-1 text-xs dark:border-white/10">
                  {o.status ?? "-"}
                </span>
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => download(o.id)}
                    className="rounded-lg border border-black/10 px-3 py-2 text-xs hover:bg-black/5 disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/10"
                  >
                    Download File
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => updateStatus(o.id, "diproses")}
                    className="rounded-lg border border-black/10 px-3 py-2 text-xs hover:bg-black/5 disabled:opacity-50 dark:border-white/10 dark:hover:bg-white/10"
                  >
                    Diproses
                  </button>
                  <button
                    type="button"
                    disabled={busyId === o.id}
                    onClick={() => updateStatus(o.id, "selesai")}
                    className="rounded-lg bg-black px-3 py-2 text-xs text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                  >
                    Selesai
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

