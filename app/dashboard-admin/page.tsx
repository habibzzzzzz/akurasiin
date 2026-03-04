import { createSupabaseServerClient } from "@/lib/supabase/server";
import AdminTable from "./table";

export const dynamic = "force-dynamic";

export default async function DashboardAdminPage() {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, created_at, customer_name, whatsapp, file_path, status, payment_status, midtrans_id",
    )
    .eq("payment_status", "berhasil")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return (
      <div className="mx-auto max-w-5xl p-6">
        <h1 className="text-2xl font-semibold">Dashboard Admin</h1>
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          Error load data: {error.message}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl p-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Dashboard Admin</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-300">
          List order dengan <span className="font-medium">payment_status = berhasil</span>.
        </p>
      </div>

      <div className="mt-6">
        <AdminTable orders={data ?? []} />
      </div>
    </div>
  );
}

