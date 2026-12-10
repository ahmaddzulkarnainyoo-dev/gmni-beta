import Link from "next/link";
import { requireAuthUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { amanAsync } from "@/lib/kueri-aman";
import { LogoGMNI } from "@/components/brand/LogoGMNI";
import { DasborDrawer } from "@/components/dasbor/DasborDrawer";
import { DasborSidebar } from "@/components/dasbor/DasborSidebar";
import { DasborBottomNav } from "@/components/dasbor/DasborBottomNav";

// Named export selain default/metadata dilarang Next 16 di layout - konstanta lokal.
const MENU_DASBOR: Array<{ label: string; href: string }> = [
  { label: "Ringkasan", href: "/dasbor" },
  { label: "Feed Kader", href: "/dasbor/feed" },
  { label: "Komunitas Isu", href: "/dasbor/komunitas" },
  { label: "Iuran Kas", href: "/dasbor/kas" },
  { label: "Tulis Artikel", href: "/dasbor/tulis" },
  { label: "Tulisan Saya", href: "/dasbor/tulisan-saya" },
  { label: "Tersimpan", href: "/dasbor/tersimpan" },
  { label: "Pesan", href: "/dasbor/pesan" },
  { label: "Notifikasi", href: "/dasbor/notifikasi" },
  { label: "Pencapaian", href: "/dasbor/pencapaian" },
  { label: "Radar Narasi", href: "/dasbor/radar" },
  { label: "Pengaturan", href: "/dasbor/pengaturan" },
];

/** Item menu dasbor + lencana opsional (jumlah notifikasi belum dibaca). */
type ItemMenuDasbor = { label: string; href: string; lencana?: number };

export default async function DasborLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Hanya kader terverifikasi yang bisa mengakses dasbor.
  const user = await requireAuthUser();

  // Badge notifikasi belum dibaca (best-effort: DB lambat → tanpa badge).
  const belumDibaca = await amanAsync(
    () => prisma.notifikasi.count({ where: { userId: user.id, dibaca: false } }),
    0,
  );
  const menu: ItemMenuDasbor[] = MENU_DASBOR
    .filter(
      (item) =>
        item.href !== "/dasbor/komunitas" ||
        user.permissions.includes("artikel.buat"),
    )
    .map((m) =>
      m.href === "/dasbor/notifikasi" ? { ...m, lencana: belumDibaca } : m,
    );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-hitam-900 text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          {/* Drawer mobile (hamburger + breadcrumb) — tersembunyi di md ke atas */}
          <DasborDrawer menu={menu} namaKader={user.name ?? "Kader"} />
          <LogoGMNI warne="putih" className="hidden h-8 w-8 md:block" />
          <Link href="/dasbor" className="font-serif text-lg font-bold">
            info{" "}
            <span className="italic text-gmnimerah-400">Marhaen</span>
          </Link>
          <span className="ml-2 hidden border border-gmnimerah-500 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-gmnimerah-400 sm:inline-block">
            Dasbor Kader
          </span>
          <Link
            href="/"
            className="ml-auto font-mono text-[11px] uppercase tracking-widest text-kertas-300 hover:text-gmnimerah-400"
          >
            Lihat Situs
          </Link>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-4 py-6 pb-24 md:pb-6">
        <DasborSidebar menu={menu} namaKader={user.name ?? "Kader"} />
        <main id="konten" className="min-w-0 flex-1">{children}</main>
      </div>
      <DasborBottomNav
        username={user.username}
        bolehBersuara={user.permissions.includes("artikel.buat")}
      />
    </div>
  );
}
