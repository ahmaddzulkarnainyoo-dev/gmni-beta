"use client";

import Link from "next/link";
import { useState } from "react";

export type SuaraKaderPost = {
  id: string; isi: string; gambarUrl: string | null; createdAt: string;
  reaksiSaya: boolean; _count: { reaksi: number; komentar: number };
  penulis: { username: string; namaLengkap: string; fotoProfil: string | null; daerahAsal: string | null };
};

function waktu(value: string) {
  return new Intl.RelativeTimeFormat("id", { numeric: "auto" }).format(Math.round((new Date(value).getTime() - Date.now()) / 86400000), "day");
}

export function SuaraKader({ awal }: { awal: SuaraKaderPost[] }) {
  const [posts, setPosts] = useState(awal);
  const [isi, setIsi] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    const res = await fetch(`/api/kader/postingan/${id}/reaksi`, { method: "POST" });
    if (!res.ok) return;
    const data = await res.json();
    setPosts((lama) => lama.map((p) => p.id === id ? { ...p, reaksiSaya: data.aktif, _count: { ...p._count, reaksi: data.total } } : p));
  }

  return <div className="space-y-5">
    <form onSubmit={kirim} className="border-2 border-hitam-900 bg-white p-4">
      <div className="flex items-center justify-between gap-3"><h2 className="font-serif text-xl font-extrabold text-hitam-900">Suara Kader</h2><span className="font-mono text-[10px] uppercase tracking-widest text-hitam-400">{isi.length}/1000</span></div>
      <textarea value={isi} onChange={(e) => setIsi(e.target.value)} maxLength={1000} rows={4} placeholder="Apa yang sedang kamu pikirkan tentang rakyat, gerakan, atau isu hari ini?" className="mt-3 w-full resize-y border-2 border-hitam-900 px-3 py-2 text-sm leading-relaxed" />
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-gmnimerah-700">{error}</p>}
      <button disabled={memuat || isi.trim().length < 3} className="mt-3 bg-gmnimerah-500 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-600 disabled:opacity-50">{memuat ? "Menerbitkan..." : "Terbitkan suara"}</button>
    </form>
    {posts.length === 0 ? <div className="border-4 border-dashed border-hitam-200 bg-kertas-100 p-8 text-center"><p className="font-serif text-lg font-bold">Belum ada suara kader.</p><p className="mt-1 text-sm text-hitam-500">Jadilah kader pertama yang membuka percakapan.</p></div> : posts.map((p) => <article key={p.id} className="border-2 border-hitam-900 bg-white p-4">
      <div className="flex items-center gap-3"><div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden border-2 border-hitam-900 bg-hitam-900 font-serif font-bold text-white">{p.penulis.fotoProfil ? <img src={p.penulis.fotoProfil} alt="" className="h-full w-full object-cover" /> : p.penulis.namaLengkap.slice(0, 1)}</div><div className="min-w-0"><Link href={`/profil/${p.penulis.username}`} className="font-bold text-hitam-900 hover:text-gmnimerah-600">{p.penulis.namaLengkap}</Link><p className="font-mono text-[10px] uppercase tracking-widest text-hitam-400">@{p.penulis.username} · {waktu(p.createdAt)}</p></div></div>
      <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-hitam-800">{p.isi}</p>
      <div className="mt-4 flex gap-4 border-t border-hitam-100 pt-3 font-mono text-[11px] font-bold uppercase tracking-widest"><button onClick={() => reaksi(p.id)} className={p.reaksiSaya ? "text-gmnimerah-600" : "text-hitam-500 hover:text-gmnimerah-600"}>★ Apresiasi {p._count.reaksi}</button><span className="text-hitam-400">Komentar {p._count.komentar}</span></div>
    </article>)}
  </div>;
}
