"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { KickerLabel } from "@/components/ui/KickerLabel";
import { TombolKeluar } from "@/components/ui/TombolKeluar";
import { jalurAktif } from "@/lib/nav";
import { cn } from "@/lib/utils";

type ItemMenu = { label: string; href: string; lencana?: number };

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
  const hrefProfil = username ? `/profil/${username}` : "/dasbor/pengaturan";
  const profilAktif = pathname === hrefProfil || pathname.startsWith(`${hrefProfil}/`);

  return (
    <aside className="hidden w-52 shrink-0 md:block">
      <nav aria-label="Menu dasbor" className="sticky top-4 flex flex-col gap-1">
        <KickerLabel className="mb-2">Dasbor</KickerLabel>
        {menu.map((item) => {
          const aktif = item.href === "/dasbor"
            ? pathname === "/dasbor"
            : jalurAktif(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={aktif ? "page" : undefined}
              className={cn(
                "flex items-center gap-2 border-l-2 px-3 py-2 font-sans text-sm transition-colors",
                aktif
                  ? "border-gmnimerah-500 bg-white font-bold text-hitam-900"
                  : "border-transparent font-medium text-hitam-700 hover:border-gmnimerah-500 hover:bg-white hover:text-hitam-900",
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
        <div className="mt-4 border-t border-hitam-200 pt-3">
          <Link
            href={hrefProfil}
            aria-current={profilAktif ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center gap-2 border-l-2 px-3 py-2 font-sans text-sm transition-colors",
              profilAktif
                ? "border-gmnimerah-500 bg-white font-bold text-hitam-900"
                : "border-transparent font-semibold text-hitam-700 hover:border-gmnimerah-500 hover:bg-white hover:text-hitam-900",
            )}
          >
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
              <circle cx="12" cy="8" r="4" />
              <path strokeLinecap="round" d="M4 21a8 8 0 0 1 16 0" />
            </svg>
            <span>Profil Saya</span>
          </Link>
          <span className="mt-2 block px-3 font-mono text-[11px] uppercase tracking-widest text-hitam-400">
            Masuk sebagai {namaKader}
          </span>
        </div>
        <TombolKeluar variant="link-hari" className="mt-2" />
        <Link
          href="/"
          className="mt-4 border-t border-hitam-200 px-3 pt-3 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-500 transition-colors hover:text-gmnimerah-700"
        >
          Lihat Situs Publik
        </Link>
      </nav>
    </aside>
  );
}
