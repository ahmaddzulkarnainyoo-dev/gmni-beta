import type { Metadata } from "next";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { DaftarKomunitas } from "@/components/dasbor/DaftarKomunitas";

export const metadata: Metadata = { title: "Komunitas Isu" };
export const dynamic = "force-dynamic";

export default async function HalamanKomunitas({
  searchParams,
}: {
  searchParams: Promise<{ isu?: string | string[] }>;
}) {
  const user = await requirePermission("artikel.buat");
  const params = await searchParams;
  const slugIsu = Array.isArray(params.isu) ? params.isu[0] : params.isu;
  const tagIsu = slugIsu
    ? await prisma.tag.findUnique({ where: { slug: slugIsu }, select: { id: true, nama: true } })
    : null;
  const ruang = await prisma.ruangKomunitas.findMany({
    where: { aktif: true, ...(tagIsu ? { tagId: tagIsu.id } : {}) },
    orderBy: [{ nama: "asc" }],
    select: {
      id: true,
      nama: true,
      deskripsi: true,
      aturan: true,
      tag: { select: { nama: true } },
      _count: { select: { anggota: true } },
      anggota: {
        where: { userId: user.id },
        select: { userId: true },
      },
    },
  });

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-6 border-b-2 border-hitam-900 pb-4">
        <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Lingkar diskusi terarah
        </p>
        <h1 className="mt-1 font-serif text-3xl font-extrabold text-hitam-900">
          Komunitas Isu
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-hitam-600">
          Temukan kader yang menaruh perhatian pada isu yang sama. Keanggotaan bersifat sukarela;
          daftar anggota tidak ditampilkan ke publik.
        </p>
      </header>
      <DaftarKomunitas
        fokusIsu={tagIsu?.nama}
        ruang={ruang.map((item) => ({
          id: item.id,
          nama: item.nama,
          deskripsi: item.deskripsi,
          aturan: item.aturan,
          tag: item.tag.nama,
          jumlahAnggota: item._count.anggota,
          sudahGabung: item.anggota.length > 0,
        }))}
      />
      <p className="mt-8 border-l-2 border-hitam-300 pl-3 text-xs leading-relaxed text-hitam-500">
        Ruang saat ini berfungsi sebagai direktori dan keanggotaan isu, bukan group chat. Fitur
        diskusi langsung akan dibuat terpisah setelah kebijakan enkripsi, moderasi, dan retensinya siap.
      </p>
    </div>
  );
}
