import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PanelKelolaKomunitas } from "@/components/admin/PanelKelolaKomunitas";

export const metadata: Metadata = { title: "Ruang Komunitas" };
export const dynamic = "force-dynamic";

export default async function HalamanKelolaKomunitas() {
  await requirePermission("komunitas.kelola");
  const [tags, moderators, ruang] = await Promise.all([
    prisma.tag.findMany({
      where: { ruang: null },
      orderBy: { nama: "asc" },
      select: { id: true, nama: true },
    }),
    prisma.user.findMany({
      where: {
        statusAkun: "AKTIF",
        role: { permissions: { some: { permission: { kode: "artikel.buat" } } } },
      },
      orderBy: { namaLengkap: "asc" },
      select: { id: true, namaLengkap: true, username: true },
    }),
    prisma.ruangKomunitas.findMany({
      orderBy: [{ aktif: "desc" }, { nama: "asc" }],
      select: {
        id: true,
        nama: true,
        deskripsi: true,
        aturan: true,
        aktif: true,
        tagId: true,
        tag: { select: { nama: true } },
        moderatorId: true,
        moderator: { select: { namaLengkap: true, username: true } },
        _count: { select: { anggota: true } },
      },
    }),
  ]);

  return (
    <div className="mx-auto max-w-4xl">
      <header className="border-b-2 border-hitam-900 pb-3">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Komunitas terarah · P1
        </p>
        <h1 className="mt-1 font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Kelola Ruang Komunitas
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-hitam-500">
          Buka ruang hanya saat ada tujuan dan moderator yang siap mengelolanya. Keanggotaan tidak
          ditampilkan sebagai daftar publik.
        </p>
      </header>
      <PanelKelolaKomunitas
        tags={tags}
        moderators={moderators.map((item) => ({
          id: item.id,
          nama: item.namaLengkap,
          username: item.username,
        }))}
        ruang={ruang.map((item) => ({
          id: item.id,
          nama: item.nama,
          deskripsi: item.deskripsi,
          aturan: item.aturan,
          aktif: item.aktif,
          tagId: item.tagId,
          tagNama: item.tag.nama,
          moderatorId: item.moderatorId,
          moderatorNama: item.moderator.namaLengkap,
          moderatorUsername: item.moderator.username,
          jumlahAnggota: item._count.anggota,
        }))}
      />
    </div>
  );
}
