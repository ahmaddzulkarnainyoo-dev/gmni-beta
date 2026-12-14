import { redirect } from "next/navigation";
import { getRadarAccess } from "@/lib/radar-access";

const REPOS = [
  ["Hoaxy", "Pelacakan penyebaran klaim dan artikel lintas sumber.", "https://github.com/IUNetSci/hoaxy"],
  ["Media Cloud", "Pencarian korpus berita dan analisis ekosistem media.", "https://github.com/mediacloud"],
  ["BERTopic", "Inspirasi pengelompokan tema berbasis embedding dan topic modeling.", "https://github.com/MaartenGr/BERTopic"],
  ["Botometer", "Rujukan untuk membaca sinyal perilaku akun; bukan vonis otomatis.", "https://github.com/IUNetSci/botometer-python"],
] as const;

export default async function RadarMethodPage() {
  const access = await getRadarAccess();
  if (!access.user) redirect(access.status === 401 ? "/login" : "/dasbor");

  return (
    <main className="min-h-screen bg-[#11100f] text-[#f2ebdd]">
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <header className="flex items-start justify-between gap-5 border-b border-[#f2ebdd]/15 pb-8">
          <div><p className="font-mono text-[10px] uppercase tracking-[0.24em] text-[#c49a55]">Radar Narasi / Metode</p><h1 className="mt-3 max-w-2xl font-serif text-4xl leading-tight sm:text-6xl">Bagaimana Radar bekerja.</h1><p className="mt-5 max-w-2xl text-sm leading-7 text-[#c6bba8]">Radar membantu membaca pola pemberitaan secara transparan: setiap langkah dapat ditinjau ulang dan setiap kesimpulan tetap kembali pada bukti sumber.</p></div>
          <a href="/dasbor/radar" className="shrink-0 border border-[#f2ebdd]/25 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#c6bba8] hover:border-[#c49a55] hover:text-[#f2ebdd]">← Kembali</a>
        </header>

        <section className="grid gap-px border-x border-b border-[#f2ebdd]/15 sm:grid-cols-4" aria-label="Tahapan kerja">
          {["01 / Isu", "02 / Sumber", "03 / Cluster", "04 / Bukti"].map((item, index) => <div key={item} className="border-b border-[#f2ebdd]/15 p-5 sm:border-b-0 sm:border-r last:border-r-0"><span className="font-mono text-[10px] text-[#c49a55]">{item}</span><p className="mt-4 font-serif text-xl">{["Tulis pertanyaan", "Tarik berita", "Kelompokkan pola", "Uji pembacaan"][index]}</p></div>)}
        </section>

        <section className="grid gap-10 border-b border-[#f2ebdd]/15 py-12 lg:grid-cols-2"><div><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c49a55]">Prinsip</p><h2 className="mt-3 font-serif text-3xl">Dari pertanyaan, bukan vonis.</h2></div><ol className="space-y-5 text-sm leading-7 text-[#c6bba8]"><li><strong className="text-[#f2ebdd]">1. Isu-first.</strong> Kamu menulis isu atau pertanyaan; Radar mengambil kandidat berita, bukan meminta kamu menyalin artikel.</li><li><strong className="text-[#f2ebdd]">2. Lintas sumber.</strong> Kandidat dapat dipilih, dihapus, difilter, atau diganti sebelum analisis.</li><li><strong className="text-[#f2ebdd]">3. Cluster dapat ditinjau.</strong> Peta awal menunjukkan kemiripan topik, bukan bukti koordinasi atau niat.</li><li><strong className="text-[#f2ebdd]">4. Kembali ke bukti.</strong> Hasil menyimpan sumber, kutipan, waktu, dan langkah verifikasi agar pembacaan bisa diuji.</li></ol></section>

        <section className="border-b border-[#f2ebdd]/15 py-12"><p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#c49a55]">Referensi terbuka</p><h2 className="mt-3 font-serif text-3xl">Dibangun dari praktik yang bisa dipelajari.</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-[#c6bba8]">Radar tidak menyalin satu alat. Kami menggabungkan pola kerja riset media, topic modeling, dan pemeriksaan perilaku dengan batasan yang jelas.</p><div className="mt-7 grid gap-3 sm:grid-cols-2">{REPOS.map(([name, description, url]) => <a key={name} href={url} target="_blank" rel="noreferrer" className="border border-[#f2ebdd]/15 p-5 transition hover:border-[#c49a55] hover:bg-[#f2ebdd]/5"><p className="font-serif text-xl text-[#f2ebdd]">{name} ↗</p><p className="mt-2 text-sm leading-6 text-[#c6bba8]">{description}</p><p className="mt-4 break-all font-mono text-[10px] text-[#8b8174]">{url}</p></a>)}</div></section>

        <footer className="flex flex-wrap justify-between gap-4 pt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-[#8b8174]"><span>Metode transparan · keputusan tetap di tanganmu</span><a href="/dasbor/radar/ruang" className="text-[#c49a55] hover:text-[#f2ebdd]">Masuk ke ruang analisis →</a></footer>
      </div>
    </main>
  );
}
