"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { TombolKeluar } from "@/components/ui/TombolKeluar";
import { jalurAktif } from "@/lib/nav";
import { cn } from "@/lib/utils";

type ItemMenu = { label: string; href: string; bagian: string; lencana?: number };

export function DasborSidebar({
  menu,
  namaKader,
  username,
}: {
  menu: ItemMenu[];
  namaKader: string;
  username?: string;
}) {
  const pathname = usePathname();
  if (pathname.startsWith("/dasbor/pesan")) return null;
  const hrefProfil = username ? `/profil/${username}` : "/dasbor/pengaturan";
  const profilAktif = pathname === hrefProfil || pathname.startsWith(`${hrefProfil}/`);

  return (
    <aside className="hidden w-52 shrink-0 md:block">
      <nav aria-label="Menu dasbor" className="sticky top-4 flex flex-col gap-3">
        <div className="rounded-xl border border-hitam-200 bg-kertas-50 p-2.5 shadow-sm">
          <KickerLabel className="mb-2 px-2">Dasbor Kader</KickerLabel>
          {Array.from(new Set(menu.map((item) => item.bagian))).map((bagian) => (
            <section key={bagian} aria-label={bagian} className="mb-3 last:mb-0">
              <p className="mb-1 px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400">
                {bagian}
              </p>
              {menu.filter((item) => item.bagian === bagian).map((item) => {
                const aktif = item.href === "/dasbor"
                  ? pathname === "/dasbor"
                  : jalurAktif(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={aktif ? "page" : undefined}
                    className={cn(
                      "flex min-h-10 items-center gap-2 rounded-lg border-l-2 px-3 py-2 font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500",
                      aktif
                        ? "border-gmnimerah-500 bg-white font-bold text-gmnimerah-700 shadow-sm"
                        : "border-transparent font-medium text-hitam-700 hover:border-gmnimerah-300 hover:bg-white hover:text-hitam-900",
                    )}
                  >
                    <span>{item.label}</span>
                    {item.lencana !== undefined && item.lencana > 0 ? (
                      <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-gmnimerah-500 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                        {item.lencana > 99 ? "99+" : item.lencana}
                      </span>
                    ) : item.lencana === 0 ? (
                      <span aria-hidden className="ml-auto inline-block h-1.5 w-1.5 rounded-full bg-gmnimerah-500/40" />
                    ) : null}
                  </Link>
                );
              })}
            </section>
          ))}
        </div>
        <div className="rounded-xl border border-hitam-200 bg-white p-2.5">
          <Link
            href={hrefProfil}
            aria-current={profilAktif ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2 rounded-lg border-l-2 px-3 py-2 font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500",
              profilAktif
                ? "border-gmnimerah-500 bg-gmnimerah-50 font-bold text-gmnimerah-700"
                : "border-transparent font-semibold text-hitam-700 hover:border-gmnimerah-300 hover:bg-kertas-50 hover:text-hitam-900",
            )}
          >
            <span aria-hidden className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-hitam-100 font-mono text-xs font-bold text-hitam-700">
              {namaKader.trim().charAt(0).toUpperCase() || "K"}
            </span>
            <span>Profil Saya</span>
          </Link>
          <span className="mt-2 block truncate px-3 font-mono text-[10px] text-hitam-500" title={namaKader}>
            {namaKader}
          </span>
          <TombolKeluar variant="link-hari" className="mt-1 w-full justify-start rounded-lg px-3" />
        </div>
        <Link
          href="/"
          className="px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500 transition-colors hover:text-gmnimerah-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500"
        >
          Lihat Situs Publik
        </Link>
      </nav>
    </aside>
  );
}
