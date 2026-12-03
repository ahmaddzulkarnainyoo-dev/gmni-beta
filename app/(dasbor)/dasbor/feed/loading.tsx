export default function LoadingFeedKader() {
  return (
    <div className="mx-auto max-w-3xl" role="status" aria-live="polite" aria-label="Memuat feed Suara Kader">
      <span className="sr-only">Suara Kader sedang dimuat. Mohon tunggu.</span>
      <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
        <div className="mb-6 border-b-2 border-hitam-200 pb-3">
          <div className="h-3 w-40 rounded bg-hitam-200" />
          <div className="mt-3 h-9 w-56 rounded bg-hitam-200" />
          <div className="mt-3 h-4 w-full max-w-xl rounded bg-hitam-100" />
        </div>
        <div className="mb-5 flex gap-6 border-b-2 border-hitam-200 pb-3"><div className="h-7 w-20 rounded bg-hitam-200" /><div className="h-7 w-24 rounded bg-hitam-100" /></div>
        <div className="mb-5 h-48 border-2 border-hitam-200 bg-hitam-50" />
        <div className="space-y-5">
          {[0, 1, 2].map((item) => <article key={item} className="border-2 border-hitam-200 bg-white p-4"><div className="h-5 w-44 rounded bg-hitam-100" /><div className="mt-5 h-4 w-full rounded bg-hitam-100" /><div className="mt-2 h-4 w-4/5 rounded bg-hitam-100" /><div className="mt-5 h-8 w-40 rounded bg-hitam-50" /></article>)}
        </div>
      </div>
    </div>
  );
}
