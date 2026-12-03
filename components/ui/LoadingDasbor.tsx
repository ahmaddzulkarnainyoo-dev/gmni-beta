export function LoadingDasbor({ label }: { label: string }) {
  return (
    <div aria-busy="true" className="space-y-6">
      <p role="status" className="sr-only">
        Memuat {label}...
      </p>
      <div className="animate-pulse space-y-3 motion-reduce:animate-none">
        <div className="h-3 w-28 bg-hitam-200" />
        <div className="h-9 w-64 max-w-full bg-hitam-200" />
        <div className="h-3 w-48 max-w-full bg-hitam-100" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="animate-pulse space-y-3 border-2 border-hitam-200 bg-white p-4 motion-reduce:animate-none"
          >
            <div className="h-3 w-24 bg-hitam-200" />
            <div className="h-8 w-16 bg-hitam-100" />
            <div className="h-3 w-full bg-hitam-100" />
          </div>
        ))}
      </div>

      <div className="animate-pulse border-2 border-hitam-200 bg-white p-4 motion-reduce:animate-none">
        <div className="h-5 w-48 max-w-full bg-hitam-200" />
        <div className="mt-5 space-y-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="h-10 bg-hitam-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
