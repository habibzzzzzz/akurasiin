export default async function ThanksPage({
  searchParams,
}: {
  searchParams: { invoice?: string };
}) {
  const { invoice } = searchParams;

  return (
    <div className="min-h-screen bg-zinc-50 px-4 py-12 text-zinc-900 dark:bg-black dark:text-zinc-50">
      <div className="mx-auto w-full max-w-xl">
        <div className="rounded-2xl border border-black/10 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-zinc-950">
          <h1 className="text-2xl font-semibold tracking-tight">
            Terima kasih, pesanan diterima
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-300">
            Kalau pembayaran sudah sukses, sistem akan memproses order adek dan
            admin akan cek Turnitin secara manual.
          </p>

          <div className="mt-5 rounded-xl border border-black/10 bg-zinc-50 p-4 text-sm dark:border-white/10 dark:bg-zinc-900">
            <div className="flex items-center justify-between gap-3">
              <span className="text-zinc-600 dark:text-zinc-300">Invoice</span>
              <span className="font-mono text-xs">{invoice ?? "-"}</span>
            </div>
          </div>

          <a
            href="/"
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-black px-4 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
          >
            Kembali ke halaman order
          </a>
        </div>
      </div>
    </div>
  );
}

