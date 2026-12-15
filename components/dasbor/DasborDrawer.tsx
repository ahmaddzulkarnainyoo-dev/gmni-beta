"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { jalurAktif } from "@/lib/nav";
import { TombolKeluar } from "@/components/ui/TombolKeluar";

type ItemMenu = { label: string; href: string; bagian: string; lencana?: number };

/**
 * Navigasi dasbor kader seluler: hamburger di header membuka drawer
 * off-canvas dari kiri + backdrop gelap (pola identik `AdminDrawer`).
 * Sidebar desktop permanen tersembunyi di `md:` ke atas.
 */
export function DasborDrawer({
  menu,
  namaKader,
  username,
  hrefSitus = "/",
}: {
  menu: ItemMenu[];
  namaKader: string;
  username?: string;
  hrefSitus?: string;
}) {
  const [buka, setBuka] = useState(false);
  const pathname = usePathname();

  const aktif = (href: string) => href === "/dasbor"
    ? pathname === "/dasbor"
    : jalurAktif(pathname, href);
  const labelPrimer = pathname === "/dasbor"
    ? "Ringkasan"
    : pathname.startsWith("/dasbor/feed")
      ? "Feed Kader"
      : pathname.startsWith("/dasbor/komunitas")
        ? "Komunitas Isu"
        : pathname.startsWith("/profil/")
          ? "Profil"
          : undefined;
  const halamanAktif = labelPrimer ?? menu.find((m) => aktif(m.href))?.label ?? "Dasbor";

  useEffect(() => {
    if (!buka) return;
    const tutupSaatEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBuka(false);
    };
    document.addEventListener("keydown", tutupSaatEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tutupSaatEscape);
      document.body.style.overflow = "";
    };
  }, [buka]);

  if (pathname.startsWith("/dasbor/pesan")) return null;

  return (
    <div className="contents md:hidden">
      <button
        type="button"
        aria-label={buka ? "Tutup menu dasbor" : "Buka menu dasbor"}
        aria-expanded={buka}
        onClick={() => setBuka((v) => !v)}
        className="flex min-h-11 min-w-11 items-center justify-center border border-white/30 text-white transition-colors hover:border-gmnimerah-400 hover:text-gmnimerah-400"
      >
        <svg
          aria-hidden
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          className="h-5 w-5"
        >
          <path strokeLinecap="round" d="M3 5h14M3 10h14M3 15h14" />
        </svg>
      </button>
      <span className="truncate font-mono text-[11px] uppercase tracking-widest text-kertas-300">
        Dasbor / <span className="text-white">{halamanAktif}</span>
      </span>

      {/* Backdrop gelap — klik menutup drawer */}
      <div
        aria-hidden={!buka}
        onClick={() => setBuka(false)}
        className={cn(
          "fixed inset-0 z-40 bg-hitam-900/60 transition-opacity duration-300",
          buka ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />

      {/* Drawer off-canvas dari kiri */}
      <aside
        aria-label="Menu dasbor seluler"
        aria-hidden={!buka}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-80 max-w-[88vw] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out",
          buka ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex min-h-16 items-center justify-between gap-2 border-b-2 border-gmnimerah-500 bg-hitam-900 px-4 text-white">
          <div>
            <p className="font-serif text-base font-bold">
              info <span className="italic text-gmnimerah-400">Marhaen</span>
            </p>
            <p className="mt-0.5 font-mono text-[9px] uppercase tracking-[0.18em] text-kertas-300">Navigasi kader</p>
          </div>
          <button
            type="button"
            aria-label="Tutup menu dasbor"
            onClick={() => setBuka(false)}
            className="flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-white/30 font-mono text-sm transition-colors hover:border-gmnimerah-400 hover:text-gmnimerah-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-400"
          >
            ✕
          </button>
        </div>

        <nav aria-label="Menu dasbor seluler" className="flex-1 overflow-y-auto p-3">
          {Array.from(new Set(menu.map((m) => m.bagian))).map((bagian) => (
            <section key={bagian} aria-label={bagian} className="mb-4 last:mb-0">
              <p className="mb-1.5 px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400">
                {bagian}
              </p>
              <div className="flex flex-col gap-0.5">
                {menu.filter((m) => m.bagian === bagian).map((m) => {
                  const itemAktif = aktif(m.href);
                  return (
                    <Link
                      key={m.href}
                      href={m.href}
                      onClick={() => setBuka(false)}
                      aria-current={itemAktif ? "page" : undefined}
                      className={cn(
                        "flex min-h-11 items-center gap-2 rounded-lg border-l-[3px] px-3 py-2.5 font-sans text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500",
                        itemAktif
                          ? "border-gmnimerah-500 bg-gmnimerah-50 font-bold text-gmnimerah-700"
                          : "border-transparent font-medium text-hitam-700 hover:border-gmnimerah-300 hover:bg-kertas-100",
                      )}
                    >
                      <span>{m.label}</span>
                      {m.lencana !== undefined && m.lencana > 0 && (
                        <span className="ml-auto inline-flex min-w-5 items-center justify-center rounded-full bg-gmnimerah-500 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                          {m.lencana > 99 ? "99+" : m.lencana}
                        </span>
                      )}
                      {m.lencana === 0 && (
                        <span aria-hidden className="ml-auto inline-block h-1.5 w-1.5 rounded-full bg-gmnimerah-500/40" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-hitam-200 bg-kertas-50 p-3">
          {username && (
            <Link
              href={`/profil/${username}`}
              onClick={() => setBuka(false)}
              className="mb-3 flex items-center gap-3 rounded-xl border border-hitam-200 bg-white p-3 transition-colors hover:border-gmnimerah-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500"
            >
              <span aria-hidden className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-hitam-900 font-mono text-sm font-bold text-white">
                {namaKader.trim().charAt(0).toUpperCase() || "K"}
              </span>
              <span className="min-w-0">
                <span className="block font-mono text-[9px] uppercase tracking-widest text-hitam-400">Profil kader</span>
                <span className="block truncate font-sans text-sm font-semibold text-hitam-900">{namaKader}</span>
              </span>
              <span aria-hidden className="ml-auto text-hitam-400">›</span>
            </Link>
          )}
          <Link
            href={hrefSitus}
            onClick={() => setBuka(false)}
            className="mb-2 flex min-h-10 items-center rounded-lg px-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600 hover:bg-white hover:text-gmnimerah-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gmnimerah-500"
          >
            Lihat Situs Publik
          </Link>
          {!username && <span className="block px-2 font-mono text-[10px] text-hitam-400">Masuk sebagai {namaKader}</span>}
          <TombolKeluar variant="tombol-drawer" className="w-full rounded-lg" />
        </div>
      </aside>
    </div>
  );
}
