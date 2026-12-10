import type { Metadata } from "next";
import Link from "next/link";
import { requirePermission } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { TogglePrivasi } from "@/components/dasbor/TogglePrivasi";
import { WidgetDuaFaktor } from "@/components/dasbor/WidgetDuaFaktor";
import { WidgetFotoProfil } from "@/components/dasbor/WidgetFotoProfil";
import { FormProfil } from "@/components/dasbor/FormProfil";
import { DaftarBlokir } from "@/components/dasbor/DaftarBlokir";
import { PilihanFokusIsu } from "@/components/dasbor/PilihanFokusIsu";
import { PreferensiDigestKomunitas } from "@/components/dasbor/PreferensiDigestKomunitas";
import { amanAsync } from "@/lib/kueri-aman";

export const metadata: Metadata = { title: "Pengaturan" };
export const dynamic = "force-dynamic";

export default async function HalamanPengaturan({
  searchParams,
}: {
  searchParams: Promise<{ wajib2fa?: string }>;
}) {
  const user = await requirePermission("profil.edit_sendiri");
  const { wajib2fa } = await searchParams;

  const [pengguna, hasilBlokir, hasilTag] = await Promise.all([
    amanAsync(() => prisma.user.findUnique({
      where: { id: user.id },
      select: {
        namaLengkap: true,
        username: true,
        email: true,
        bio: true,
        daerahAsal: true,
        cabangDpc: true,
        komisariat: true,
        fotoProfil: true,
        profilTersembunyi: true,
        is2FAEnabled: true,
        fokusIsuPublik: true,
        terimaDigestKomunitas: true,
        fokusIsu: { select: { tag: { select: { id: true, nama: true } } } },
      },
    }), null),
    amanAsync(() => prisma.blokirKader.findMany({
      where: { pemblokirId: user.id },
      orderBy: { createdAt: "desc" },
      select: {
        diblokir: {
          select: { id: true, username: true, namaLengkap: true, daerahAsal: true, statusAkun: true },
        },
      },
    }), null),
    amanAsync(() => prisma.tag.findMany({
      orderBy: { nama: "asc" },
      select: { id: true, nama: true },
    }), null),
  ]);
  const gagalMemuatPengguna = pengguna === null;
  const gagalMemuatBlokir = hasilBlokir === null;
  const gagalMemuatTag = hasilTag === null;
  const daftarBlokir = hasilBlokir ?? [];
  const daftarTag = hasilTag ?? [];
  const itemKelengkapanProfil = pengguna ? [
    { label: "Foto profil", selesai: Boolean(pengguna.fotoProfil) },
    { label: "Bio", selesai: Boolean(pengguna.bio?.trim()) },
    { label: "Daerah asal", selesai: Boolean(pengguna.daerahAsal?.trim()) },
    { label: "DPC", selesai: Boolean(pengguna.cabangDpc?.trim()) },
    { label: "Komisariat", selesai: Boolean(pengguna.komisariat?.trim()) },
    { label: "Fokus isu", selesai: pengguna.fokusIsu.length > 0 },
  ] : [];
  const jumlahKelengkapan = itemKelengkapanProfil.filter((item) => item.selesai).length;
  const persentaseKelengkapan = itemKelengkapanProfil.length
    ? Math.round((jumlahKelengkapan / itemKelengkapanProfil.length) * 100)
    : 0;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="border-b-2 border-hitam-900 pb-3">
        <h1 className="font-serif text-2xl font-extrabold text-hitam-900 md:text-3xl">
          Pengaturan
        </h1>
        <p className="mt-1 text-sm text-hitam-500">
          Kelola profil, privasi, komunitas, dan keamanan akun.
        </p>
      </div>
      <nav aria-label="Bagian pengaturan" className="sticky top-0 z-10 mt-4 flex gap-2 overflow-x-auto border-b-2 border-hitam-900 bg-kertas-100 py-3">
        <a href="#profil" className="shrink-0 border border-hitam-900 bg-white px-3 py-2 text-sm font-semibold hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Profil</a>
        <a href="#komunitas" className="shrink-0 border border-hitam-900 bg-white px-3 py-2 text-sm font-semibold hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Privasi & komunitas</a>
        <a href="#keamanan" className="shrink-0 border border-hitam-900 bg-white px-3 py-2 text-sm font-semibold hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Keamanan</a>
      </nav>
      {(gagalMemuatPengguna || gagalMemuatBlokir || gagalMemuatTag) && (
        <div role="status" className="mt-4 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-800">
          <p className="font-bold">Sebagian pengaturan belum dapat dimuat.</p>
          <p className="mt-1">{gagalMemuatPengguna ? "Data akun dan profil tidak tersedia. " : ""}{gagalMemuatBlokir ? "Daftar akun yang diblokir sementara tidak tersedia. " : ""}{gagalMemuatTag ? "Pilihan fokus isu sementara tidak tersedia. " : ""}Bagian lain yang berhasil dimuat tetap bisa digunakan. Coba muat ulang beberapa saat lagi.</p>
        </div>
      )}
      {wajib2fa === "1" && (
        <div className="mt-4 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-4 py-3 text-sm text-gmnimerah-800">
          <p className="font-bold">Autentikasi dua faktor wajib diaktifkan.</p>
          <p className="mt-1">Akun Super Admin dan Editor harus menyelesaikan pengaturan 2FA sebelum dapat kembali ke area admin.</p>
        </div>
      )}

      <section id="profil" aria-labelledby="judul-profil" className="scroll-mt-24 pt-6">
        <h2 id="judul-profil" className="font-serif text-xl font-extrabold text-hitam-900">Profil</h2>
        <p className="mt-1 text-sm text-hitam-500">Kelola identitas dan foto yang ditampilkan kepada kader lain.</p>
        {pengguna ? <>
          <div className="mt-4 border-2 border-hitam-900 bg-white p-5"><p className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">Akun</p><dl className="mt-3 grid gap-3 text-sm"><div className="flex justify-between gap-4"><dt className="text-hitam-500">Username</dt><dd className="font-mono text-hitam-900">@{pengguna.username}</dd></div><div className="flex justify-between gap-4"><dt className="text-hitam-500">Email</dt><dd className="text-hitam-900">{pengguna.email}</dd></div></dl></div>
          <aside aria-labelledby="kelengkapan-profil-title" className="mt-4 border-2 border-hitam-900 bg-kertas-100 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 id="kelengkapan-profil-title" className="font-serif text-lg font-bold text-hitam-900">Kelengkapan profil</h3>
              <p className="font-mono text-sm font-bold text-gmnimerah-700">{jumlahKelengkapan}/{itemKelengkapanProfil.length} · {persentaseKelengkapan}%</p>
            </div>
            <progress aria-label={`Kelengkapan profil ${persentaseKelengkapan}%`} className="mt-3 h-2 w-full accent-gmnimerah-600" value={persentaseKelengkapan} max={100} />
            <ul className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {itemKelengkapanProfil.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 border-b border-hitam-200 py-1.5">
                  <span className="text-hitam-800">{item.label}</span>
                  <span className={item.selesai ? "font-semibold text-hitam-700" : "font-semibold text-gmnimerah-700"}>
                    {item.selesai ? "Terisi" : "Belum diisi"}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3">
              {jumlahKelengkapan < itemKelengkapanProfil.length && <a href="#form-profil" className="inline-flex min-h-10 items-center border-2 border-hitam-900 bg-hitam-900 px-4 text-sm font-bold text-white hover:bg-gmnimerah-700">Lengkapi profil</a>}
              <Link href={`/profil/${pengguna.username}`} className="inline-flex min-h-10 items-center border-2 border-hitam-900 bg-white px-4 text-sm font-bold text-hitam-900 hover:bg-kertas-200">Lihat profil publik</Link>
            </div>
          </aside>
          <FormProfil awal={pengguna} />
          <WidgetFotoProfil urlAwal={pengguna.fotoProfil} namaLengkap={pengguna.namaLengkap} />
        </> : <p className="mt-4 border-2 border-hitam-300 bg-white p-4 text-sm text-hitam-700">Data profil belum tersedia. Muat ulang halaman untuk mencoba kembali.</p>}
      </section>

      <section id="komunitas" aria-labelledby="judul-komunitas" className="scroll-mt-24 pt-8">
        <h2 id="judul-komunitas" className="font-serif text-xl font-extrabold text-hitam-900">Privasi & komunitas</h2>
        <p className="mt-1 text-sm text-hitam-500">Atur visibilitas profil, topik yang kamu ikuti, dan interaksi komunitas.</p>
        {pengguna && <>
          <TogglePrivasi aktif={pengguna.profilTersembunyi} />
          {gagalMemuatTag
            ? <p className="mt-6 border-2 border-hitam-300 bg-white p-4 text-sm text-hitam-700">Daftar fokus isu belum dapat dimuat. Bagian privasi dan digest tetap bisa digunakan.</p>
            : <PilihanFokusIsu tagTersedia={daftarTag} fokusAwal={pengguna.fokusIsu.map((item) => item.tag)} publikAwal={pengguna.fokusIsuPublik} />}
          {gagalMemuatBlokir ? <p className="mt-6 border-2 border-hitam-300 bg-white p-4 text-sm text-hitam-700">Daftar blokir belum dapat dimuat. Pengaturan lain tetap bisa digunakan.</p> : <DaftarBlokir awal={daftarBlokir.map((item) => item.diblokir)} />}
          <PreferensiDigestKomunitas aktif={pengguna.terimaDigestKomunitas} />
        </>}
      </section>

      <section id="keamanan" aria-labelledby="judul-keamanan" className="scroll-mt-24 pt-8">
        <h2 id="judul-keamanan" className="font-serif text-xl font-extrabold text-hitam-900">Keamanan akun</h2>
        <p className="mt-1 text-sm text-hitam-500">Lindungi akun dengan autentikasi dua faktor.</p>
        {pengguna && <WidgetDuaFaktor aktifAwal={pengguna.is2FAEnabled} wajib={wajib2fa === "1"} />}
      </section>
    </div>
  );
}
