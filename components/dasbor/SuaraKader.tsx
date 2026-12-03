"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type SuaraKaderPost = {
  id: string; isi: string; gambarUrl: string | null; createdAt: string;
  reaksiSaya: boolean; _count: { reaksi: number; komentar: number };
  penulis: { username: string; namaLengkap: string; fotoProfil: string | null; daerahAsal: string | null };
};

export type SuaraKaderAktivitas =
  | {
      jenis: "artikel";
      id: string;
      createdAt: string;
      href: string;
      judul: string;
      ringkasan: string | null;
      kategori: string;
      penulis: string;
    }
  | {
      jenis: "prompt";
      id: string;
      createdAt: string;
      href: string;
      pertanyaan: string;
      namaRuang: string;
      tutupAt: string;
    }
  | {
      jenis: "acara";
      id: string;
      createdAt: string;
      href: string;
      judul: string;
      deskripsi: string;
      lokasi: string | null;
      mulaiAt: string;
      namaRuang: string;
      jumlahRsvp: number;
    };

type KomentarPost = {
  id: string;
  isi: string;
  createdAt: string;
  penulis: { username: string; namaLengkap: string; fotoProfil: string | null };
  balasan: KomentarPost[];
};

function waktu(value: string) {
  return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(Math.round((new Date(value).getTime() - Date.now()) / 86400000), "day");
}

function tanggal(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function waktuAcara(value: string) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

export function SuaraKader({
  awal,
  aktivitas = [],
  mengikuti = false,
  gagalMemuat = false,
}: {
  awal: SuaraKaderPost[];
  aktivitas?: SuaraKaderAktivitas[];
  mengikuti?: boolean;
  gagalMemuat?: boolean;
}) {
  const router = useRouter();
  const [posts, setPosts] = useState(awal);
  const [isi, setIsi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [komentar, setKomentar] = useState<Record<string, KomentarPost[]>>({});
  const [komentarTerbuka, setKomentarTerbuka] = useState<string | null>(null);
  const [isiKomentar, setIsiKomentar] = useState("");
  const [balasKe, setBalasKe] = useState<{ postinganId: string; komentarId: string; nama: string } | null>(null);
  const [memuatKomentar, setMemuatKomentar] = useState(false);
  const [laporanKomentar, setLaporanKomentar] = useState<{ id: string; pesan: string; error: boolean } | null>(null);
  const [memuatLaporanKomentar, setMemuatLaporanKomentar] = useState<string | null>(null);
  const [memuatReaksi, setMemuatReaksi] = useState<string | null>(null);
  const [memuatKomentarUntuk, setMemuatKomentarUntuk] = useState<string | null>(null);
  const [gangguanInteraksi, setGangguanInteraksi] = useState<string | null>(null);
  const feed = [
    ...posts.map((post) => ({ jenis: "suara" as const, id: post.id, createdAt: post.createdAt, post })),
    ...aktivitas.map((item) => ({ jenis: "aktivitas" as const, id: item.id, createdAt: item.createdAt, item })),
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  async function kirim(event: React.FormEvent) {
    event.preventDefault();
    if (isi.trim().length < 3) return;
    setMemuat(true); setError(null);
    try {
      const res = await fetch("/api/kader/postingan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isi }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Postingan gagal diterbitkan.");
      setPosts((lama) => [data.post, ...lama]); setIsi("");
    } catch (e) { setError(e instanceof Error ? e.message : "Postingan gagal diterbitkan."); }
    finally { setMemuat(false); }
  }

  async function reaksi(id: string) {
    if (memuatReaksi) return;
    setMemuatReaksi(id);
    setGangguanInteraksi(null);
    try {
      const res = await fetch(`/api/kader/postingan/${id}/reaksi`, { method: "POST" });
      const data = await res.json() as { aktif?: boolean; total?: number; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Apresiasi belum berhasil disimpan.");
      setPosts((lama) => lama.map((p) => p.id === id ? { ...p, reaksiSaya: Boolean(data.aktif), _count: { ...p._count, reaksi: data.total ?? p._count.reaksi } } : p));
    } catch (e) {
      setGangguanInteraksi(e instanceof Error ? e.message : "Apresiasi belum berhasil disimpan.");
    } finally {
      setMemuatReaksi(null);
    }
  }

  async function bukaKomentar(id: string) {
    if (komentarTerbuka === id) { setKomentarTerbuka(null); return; }
    setKomentarTerbuka(id);
    if (komentar[id]) return;
    setMemuatKomentarUntuk(id);
    setGangguanInteraksi(null);
    try {
      const res = await fetch(`/api/kader/postingan/${id}/komentar`);
      const data = await res.json() as { komentar?: KomentarPost[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Komentar belum dapat dimuat.");
      setKomentar((lama) => ({ ...lama, [id]: data.komentar ?? [] }));
    } catch (e) {
      setGangguanInteraksi(e instanceof Error ? e.message : "Komentar belum dapat dimuat.");
    } finally {
      setMemuatKomentarUntuk(null);
    }
  }

  async function kirimKomentar(id: string) {
    if (isiKomentar.trim().length < 3) return;
    setMemuatKomentar(true); setError(null);
    try {
      const parentId = balasKe?.postinganId === id ? balasKe.komentarId : undefined;
      const res = await fetch(`/api/kader/postingan/${id}/komentar`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isi: isiKomentar, parentId }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Komentar gagal dikirim.");
      setKomentar((lama) => ({
        ...lama,
        [id]: parentId
          ? (lama[id] ?? []).map((item) => item.id === parentId ? { ...item, balasan: [...item.balasan, data.komentar] } : item)
          : [...(lama[id] ?? []), data.komentar],
      }));
      setPosts((lama) => lama.map((p) => p.id === id ? { ...p, _count: { ...p._count, komentar: p._count.komentar + 1 } } : p));
      setIsiKomentar("");
      setBalasKe(null);
    } catch (e) { setError(e instanceof Error ? e.message : "Komentar gagal dikirim."); }
    finally { setMemuatKomentar(false); }
  }

  async function lapor(id: string) {
    try {
      const res = await fetch(`/api/kader/postingan/${id}/lapor`, { method: "POST" });
      const data = await res.json() as { error?: string };
      setError(res.ok ? "Laporan diterima dan akan ditinjau." : data.error ?? "Laporan gagal dikirim.");
    } catch {
      setError("Laporan belum terkirim. Periksa koneksi lalu coba lagi.");
    }
  }

  async function laporKomentar(postinganId: string, komentarId: string) {
    setMemuatLaporanKomentar(komentarId);
    setLaporanKomentar(null);
    try {
      const res = await fetch(`/api/kader/postingan/${postinganId}/komentar/${komentarId}/lapor`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Laporan komentar gagal dikirim.");
      setLaporanKomentar({ id: postinganId, pesan: "Laporan diterima dan akan ditinjau.", error: false });
    } catch (e) {
      setLaporanKomentar({
        id: postinganId,
        pesan: e instanceof Error ? e.message : "Laporan komentar gagal dikirim.",
        error: true,
      });
    } finally {
      setMemuatLaporanKomentar(null);
    }
  }

  return <div className="space-y-5">
    {gagalMemuat && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-2 border-gmnimerah-600 bg-gmnimerah-50 p-4"><p className="text-sm font-semibold text-hitam-800">Suara kader belum dapat dimuat. Coba muat ulang feed.</p><button type="button" onClick={() => router.refresh()} className="min-h-11 border-2 border-hitam-900 px-4 py-2 font-mono text-xs font-bold uppercase tracking-wide text-hitam-900 hover:bg-hitam-900 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gmnimerah-600">Coba lagi</button></div>}
    {gangguanInteraksi && <p role="alert" className="border-l-4 border-gmnimerah-600 bg-gmnimerah-50 p-3 text-sm font-semibold text-gmnimerah-700">{gangguanInteraksi}</p>}
    <form id="buat-suara" onSubmit={kirim} className="border-2 border-hitam-900 bg-white p-4">
      <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-xl font-extrabold text-hitam-900">Suara Kader</h2><span className="font-mono text-[10px] uppercase tracking-widest text-hitam-400">{isi.length}/1000</span></div>
      <textarea value={isi} onChange={(e) => setIsi(e.target.value)} maxLength={1000} rows={4} placeholder="Apa yang sedang kamu pikirkan tentang rakyat, gerakan, atau isu hari ini?" className="mt-3 w-full resize-y border-2 border-hitam-900 px-3 py-2 text-sm leading-relaxed" />
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-gmnimerah-700">{error}</p>}
      <button disabled={memuat || isi.trim().length < 3} className="mt-3 bg-gmnimerah-500 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-600 disabled:opacity-50">{memuat ? "Menerbitkan..." : "Terbitkan suara"}</button>
    </form>
    {feed.length === 0 ? <div className="border-4 border-dashed border-hitam-200 bg-kertas-100 p-8 text-center"><p className="font-serif text-lg font-bold">{mengikuti ? "Belum ada suara dari kader yang kamu ikuti." : "Belum ada suara kader."}</p><p className="mt-1 text-sm text-hitam-500">{mengikuti ? "Ikuti beberapa kader atau lihat suara terbaru untuk menemukan percakapan." : "Jadilah kader pertama yang membuka percakapan."}</p>{mengikuti && <Link href="/cari" className="mt-4 inline-block border-2 border-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white">Temukan kader</Link>}</div> : feed.map((item) => item.jenis === "suara" ? (() => {
      const p = item.post;
      return <article id={`post-${p.id}`} key={`suara-${p.id}`} className="border-2 border-hitam-900 bg-white p-4">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden border-2 border-hitam-900 bg-hitam-900 font-serif font-bold text-white">{p.penulis.fotoProfil ? <img src={p.penulis.fotoProfil} alt="" className="h-full w-full object-cover" /> : p.penulis.namaLengkap.slice(0, 1)}</div><div className="min-w-0"><Link href={`/profil/${p.penulis.username}`} className="font-bold text-hitam-900 hover:text-gmnimerah-600">{p.penulis.namaLengkap}</Link><p className="font-mono text-[10px] uppercase tracking-widest text-hitam-400">@{p.penulis.username} · {waktu(p.createdAt)}</p></div></div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-hitam-800">{p.isi}</p>
      <div className="mt-4 flex flex-wrap gap-4 border-t border-hitam-100 pt-3 font-mono text-[11px] font-bold uppercase tracking-widest"><button type="button" disabled={memuatReaksi === p.id} aria-pressed={p.reaksiSaya} onClick={() => void reaksi(p.id)} className={p.reaksiSaya ? "min-h-11 text-gmnimerah-600 disabled:opacity-50" : "min-h-11 text-hitam-500 hover:text-gmnimerah-600 disabled:opacity-50"}>{memuatReaksi === p.id ? "Menyimpan…" : `Apresiasi ${p._count.reaksi}`}</button><button type="button" aria-expanded={komentarTerbuka === p.id} onClick={() => void bukaKomentar(p.id)} className="min-h-11 text-hitam-500 hover:text-gmnimerah-600">{memuatKomentarUntuk === p.id ? "Memuat komentar…" : `Komentar ${p._count.komentar}`}</button><button type="button" onClick={() => void lapor(p.id)} className="ml-auto min-h-11 text-hitam-400 hover:text-gmnimerah-600">Lapor</button></div>
      {komentarTerbuka === p.id && <div className="mt-4 border-t border-hitam-100 pt-4">
        {memuatKomentarUntuk === p.id && <p role="status" className="text-sm text-hitam-500">Memuat komentar…</p>}
        <div className="space-y-4">
          {(komentar[p.id] ?? []).map((k) => <div key={k.id} className="border-l-2 border-hitam-200 pl-3">
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">{k.penulis.namaLengkap} · @{k.penulis.username}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-hitam-800">{k.isi}</p>
            <div className="mt-2 flex gap-3">
              <button type="button" onClick={() => { setBalasKe({ postinganId: p.id, komentarId: k.id, nama: k.penulis.namaLengkap }); setIsiKomentar(""); }} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:underline">Balas</button>
              <button type="button" disabled={memuatLaporanKomentar === k.id} onClick={() => laporKomentar(p.id, k.id)} className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400 hover:text-gmnimerah-600 disabled:opacity-50">{memuatLaporanKomentar === k.id ? "Melaporkan..." : "Lapor"}</button>
            </div>
            {k.balasan.length > 0 && <div className="mt-3 space-y-3 border-l-2 border-hitam-100 pl-3">{k.balasan.map((balasan) => <div key={balasan.id}>
              <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">{balasan.penulis.namaLengkap} · @{balasan.penulis.username}</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-hitam-800">{balasan.isi}</p>
              <button type="button" disabled={memuatLaporanKomentar === balasan.id} onClick={() => laporKomentar(p.id, balasan.id)} className="mt-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400 hover:text-gmnimerah-600 disabled:opacity-50">{memuatLaporanKomentar === balasan.id ? "Melaporkan..." : "Lapor"}</button>
            </div>)}</div>}
          </div>)}
        </div>
        {laporanKomentar?.id === p.id && <p role={laporanKomentar.error ? "alert" : "status"} className={`mt-3 text-sm font-semibold ${laporanKomentar.error ? "text-gmnimerah-700" : "text-hitam-600"}`}>{laporanKomentar.pesan}</p>}
        <div className="mt-4">
          {balasKe?.postinganId === p.id && <div className="mb-2 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-hitam-500"><span>Membalas {balasKe.nama}</span><button type="button" onClick={() => setBalasKe(null)} className="underline">Batal</button></div>}
          <div className="flex gap-2">
            <input value={isiKomentar} onChange={(e) => setIsiKomentar(e.target.value)} maxLength={1500} aria-label={balasKe?.postinganId === p.id ? `Balas komentar ${balasKe.nama}` : "Tulis komentar"} placeholder={balasKe?.postinganId === p.id ? `Balas ${balasKe.nama}...` : "Tulis komentar..."} className="min-w-0 flex-1 border-2 border-hitam-900 px-3 py-2 text-sm" />
            <button type="button" disabled={memuatKomentar || isiKomentar.trim().length < 3} onClick={() => kirimKomentar(p.id)} className="bg-gmnimerah-500 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50">{balasKe?.postinganId === p.id ? "Balas" : "Kirim"}</button>
          </div>
        </div>
      </div>}
      </article>;
    })() : item.item.jenis === "artikel" ? (
      <article key={`artikel-${item.id}`} className="border-2 border-hitam-900 bg-kertas-100 p-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Artikel · {item.item.kategori}
        </p>
        <h2 className="mt-2 font-serif text-xl font-extrabold leading-snug text-hitam-900">
          <Link href={item.item.href} className="hover:text-gmnimerah-700">{item.item.judul}</Link>
        </h2>
        {item.item.ringkasan && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-hitam-600">{item.item.ringkasan}</p>}
        <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-hitam-500">
          {item.item.penulis} · {tanggal(item.createdAt)}
        </p>
      </article>
    ) : item.item.jenis === "prompt" ? (
      <article key={`prompt-${item.id}`} className="border-2 border-gmnimerah-500 bg-white p-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Prompt komunitas · {item.item.namaRuang}
        </p>
        <h2 className="mt-2 font-serif text-xl font-extrabold leading-snug text-hitam-900">{item.item.pertanyaan}</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
            Ditutup {tanggal(item.item.tutupAt)}
          </p>
          <Link href={item.item.href} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">
            Buka ruang dan jawab
          </Link>
        </div>
      </article>
    ) : (
      <article key={`acara-${item.id}`} className="border-2 border-hitam-900 bg-white p-4">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Agenda komunitas · {item.item.namaRuang}
        </p>
        <h2 className="mt-2 font-serif text-xl font-extrabold leading-snug text-hitam-900">{item.item.judul}</h2>
        <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-relaxed text-hitam-600">{item.item.deskripsi}</p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] uppercase tracking-widest text-hitam-500">
            {waktuAcara(item.item.mulaiAt)} WIB{item.item.lokasi ? ` · ${item.item.lokasi}` : ""} · {item.item.jumlahRsvp} RSVP
          </p>
          <Link href={item.item.href} className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 underline">
            Lihat acara
          </Link>
        </div>
      </article>
    ))}
  </div>;
}
