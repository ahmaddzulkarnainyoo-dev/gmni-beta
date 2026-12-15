import Link from "next/link";
import { requireAuthUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { amanAsync } from "@/lib/kueri-aman";
import { DasborDrawer } from "@/components/dasbor/DasborDrawer";
import { DasborSidebar } from "@/components/dasbor/DasborSidebar";
import { DasborBottomNav } from "@/components/dasbor/DasborBottomNav";

// Named export selain default/metadata dilarang Next 16 di layout - konstanta lokal.
const MENU_DASBOR: Array<{ label: string; href: string; bagian: string }> = [
  { label: "Ringkasan", href: "/dasbor", bagian: "Ruang Kader" },
  { label: "Feed Kader", href: "/dasbor/feed", bagian: "Ruang Kader" },
  { label: "Komunitas Isu", href: "/dasbor/komunitas", bagian: "Ruang Kader" },
  { label: "Iuran Kas", href: "/dasbor/kas", bagian: "Aktivitas" },
  { label: "Pesan", href: "/dasbor/pesan", bagian: "Aktivitas" },
  { label: "Notifikasi", href: "/dasbor/notifikasi", bagian: "Aktivitas" },
  { label: "Tulis Artikel", href: "/dasbor/tulis", bagian: "Konten & Karya" },
  { label: "Tulisan Saya", href: "/dasbor/tulisan-saya", bagian: "Konten & Karya" },
  { label: "Tersimpan", href: "/dasbor/tersimpan", bagian: "Konten & Karya" },
  { label: "Pencapaian", href: "/dasbor/pencapaian", bagian: "Konten & Karya" },
  { label: "Radar Narasi", href: "/dasbor/radar", bagian: "Konten & Karya" },
  { label: "Pengaturan", href: "/dasbor/pengaturan", bagian: "Akun" },
];

/** Item menu dasbor + lencana opsional (jumlah notifikasi belum dibaca). */
type ItemMenuDasbor = { label: string; href: string; bagian: string; lencana?: number };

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
  const menuDrawer = menu.filter(
    (item) => !["/dasbor", "/dasbor/feed", "/dasbor/komunitas"].includes(item.href),
  );

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-hitam-900 text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
          {/* Drawer mobile (hamburger + breadcrumb) — tersembunyi di md ke atas */}
          <DasborDrawer
            menu={menuDrawer}
            namaKader={user.name ?? "Kader"}
            username={user.username}
          />
          <img
            src="/logo.png"
            alt="Lambang GMNI"
            className="h-8 w-8 shrink-0 rounded-full object-contain"
          />
          <Link href="/dasbor" className="font-serif text-lg font-bold">
            info{" "}
            <span className="italic text-gmnimerah-400">Marhaen</span>
          </Link>
          <span className="ml-2 hidden border border-gmnimerah-500 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-widest text-gmnimerah-400 sm:inline-block">
            Dasbor Kader
          </span>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-6xl flex-1 gap-6 px-4 py-6 pb-24 md:pb-6">
        <DasborSidebar
          menu={menu}
          namaKader={user.name ?? "Kader"}
          username={user.username}
        />
        <main id="konten" className="min-w-0 flex-1">{children}</main>
      </div>
      <DasborBottomNav
        username={user.username}
        bolehBersuara={user.permissions.includes("artikel.buat")}
      />
    </div>
  );
}
