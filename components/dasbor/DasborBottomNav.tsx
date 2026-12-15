"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const ITEM = [
  { label: "Beranda", href: "/dasbor", ikon: "home" },
  { label: "Suara", href: "/dasbor/feed", ikon: "feed" },
  { label: "Komunitas", href: "/dasbor/komunitas", ikon: "community" },
  { label: "Profil", ikon: "profile" },
] as const;

function Ikon({ nama }: { nama: (typeof ITEM)[number]["ikon"] }) {
  const umum = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className: "h-6 w-6",
    "aria-hidden": true as const,
  };

  if (nama === "home") return <svg {...umum}><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /></svg>;
  if (nama === "feed") return <svg {...umum}><rect x="4" y="3" width="16" height="18" rx="3" /><path d="m10 9 5 3-5 3z" /></svg>;
  if (nama === "community") return <svg {...umum}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20c.4-3.2 2.4-5 6-5s5.6 1.8 6 5M15 15c3.3-.4 5.2 1.3 6 4" /></svg>;
  return <svg {...umum}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>;
}

/** Navigasi utama layar kecil; fitur sekunder tetap tersedia di drawer. */
export function DasborBottomNav({
  username,
  bolehBersuara,
}: {
  username?: string;
  bolehBersuara: boolean;
}) {
  const pathname = usePathname();
  const hrefProfil = username ? `/profil/${username}` : "/dasbor/pengaturan";
  const halamanEditor = pathname === "/dasbor/tulis";

  if (halamanEditor || pathname.startsWith("/dasbor/pesan")) return null;

  return (
    <nav
      aria-label="Navigasi utama dasbor"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-hitam-200 bg-kertas-50/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_24px_rgba(20,20,20,0.08)] backdrop-blur md:hidden"
    >
      <div className={cn("mx-auto grid h-16 items-center px-2", bolehBersuara ? "max-w-lg grid-cols-4" : "max-w-xs grid-cols-2")}>
        {ITEM.filter((item) => bolehBersuara || !["Suara", "Komunitas"].includes(item.label)).map((item) => {
          const href = "href" in item ? item.href : hrefProfil;
          const aktif = item.label === "Profil"
            ? pathname === hrefProfil || pathname.startsWith(`${hrefProfil}/`)
            : pathname === href || (href !== "/dasbor" && pathname.startsWith(`${href}/`));

          return (
            <Link
              key={item.label}
              href={href}
              aria-current={aktif ? "page" : undefined}
              className={cn(
                "mx-auto flex min-h-12 min-w-12 flex-col items-center justify-center gap-0.5 rounded-xl text-hitam-600 transition-colors hover:text-gmnimerah-700",
                aktif && "text-gmnimerah-700",
              )}
            >
              <Ikon nama={item.ikon} />
              <span className="text-[10px] font-semibold leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
