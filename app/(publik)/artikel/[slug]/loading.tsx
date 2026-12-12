export default function LoadingArtikel() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:py-14" role="status" aria-live="polite" aria-label="Artikel sedang dimuat">
      <span className="sr-only">Artikel sedang dimuat. Mohon tunggu.</span>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_280px]">
        <article className="min-w-0" aria-hidden="true">
          <div className="h-4 w-28 skeleton-artikel" />
          <div className="mt-5 h-10 w-full skeleton-artikel md:h-14" />
          <div className="mt-3 h-10 w-4/5 skeleton-artikel md:h-14" />
          <div className="mt-5 h-5 w-11/12 skeleton-artikel" />
          <div className="mt-2 h-5 w-3/4 skeleton-artikel" />
          <div className="mt-6 flex flex-wrap gap-4 border-y border-hitam-200 py-4"><div className="h-4 w-28 skeleton-artikel" /><div className="h-4 w-24 skeleton-artikel" /><div className="h-4 w-20 skeleton-artikel" /></div>
          <div className="mt-6 aspect-[16/9] w-full skeleton-artikel" />
          <div className="mt-6 flex flex-wrap gap-2 border-y border-hitam-200 py-3"><div className="h-11 w-28 skeleton-artikel" /><div className="h-11 w-24 skeleton-artikel" /><div className="h-11 w-24 skeleton-artikel" /></div>
          <div className="mx-auto mt-10 max-w-[68ch] space-y-4">
            <div className="h-5 w-full skeleton-artikel" /><div className="h-5 w-full skeleton-artikel" /><div className="h-5 w-11/12 skeleton-artikel" /><div className="h-5 w-full skeleton-artikel" /><div className="h-5 w-4/5 skeleton-artikel" />
          </div>
        </article>
        <div className="hidden lg:block" aria-hidden="true"><div className="h-64 skeleton-artikel" /></div>
      </div>
    </div>
  );
}
