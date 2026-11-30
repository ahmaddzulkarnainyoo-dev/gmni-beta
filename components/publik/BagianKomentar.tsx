"use client";

import type { Komentar, User } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormKomentar } from "./FormKomentar";
import { TombolLapor } from "./TombolLapor";

type KomentarArtikel = Komentar & { penulis: Pick<User, "id" | "namaLengkap" | "username"> | null };
const fmtKomentar = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function BagianKomentar({ slug, jumlah, komentar, login, namaUser, userId, nextCursor, hasMore }: {
  slug: string; jumlah: number; komentar: KomentarArtikel[]; login: boolean; namaUser?: string; userId?: string | null; nextCursor?: string | null; hasMore?: boolean;
}) {
  const router = useRouter();
  const [memuatLebih, setMemuatLebih] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editIsi, setEditIsi] = useState("");
  const [memuatEdit, setMemuatEdit] = useState(false);
  const [eror, setEror] = useState<string | null>(null);

  async function simpanEdit() {
    if (!editId || memuatEdit || editIsi.trim().length < 3) return;
    setMemuatEdit(true); setEror(null);
    try {
      const res = await fetch(`/api/komentar/${editId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isi: editIsi.trim() }) });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) { setEror(data.error ?? "Gagal menyimpan edit komentar."); return; }
      setEditId(null); setEditIsi(""); router.refresh();
    } catch { setEror("Tidak dapat menghubungi server."); } finally { setMemuatEdit(false); }
  }

  function muatLebih() {
    if (!nextCursor || memuatLebih) return;
    setMemuatLebih(true);
    const url = new URL(window.location.href); url.searchParams.set("cursor", nextCursor); router.push(url.toString());
  }

  return (
    <section id="komentar" className="mt-14 border-t-2 border-hitam-900 pt-6">
      <h2 className="font-serif text-2xl font-extrabold text-hitam-900">Komentar <span className="text-gmnimerah-600">({jumlah})</span></h2>
      {eror && <p role="alert" className="mt-3 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {komentar.length === 0 ? <p className="mt-4 text-sm text-hitam-500">Belum ada komentar. Jadilah yang pertama berdiskusi dengan santun.</p> : (
        <ul className="mt-6 space-y-5">
          {komentar.map((k) => {
            const milikSaya = Boolean(login && userId && k.penulisId === userId);
            return <li key={k.id} className="border-b border-hitam-100 pb-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-700">{k.penulis ? <><span className="text-gmnimerah-600">{k.penulis.namaLengkap}</span><span className="ml-1 text-hitam-400">· kader</span></> : k.namaTamu}</p>
                <time dateTime={k.tanggal.toISOString()} className="font-mono text-[11px] uppercase tracking-widest text-hitam-400">{fmtKomentar.format(k.tanggal)}</time>
              </div>
              {editId === k.id ? <div className="mt-2">
                <textarea value={editIsi} onChange={(e) => setEditIsi(e.target.value)} rows={3} maxLength={1500} minLength={3} className="w-full resize-y border-2 border-hitam-900 bg-white px-3 py-2 text-sm outline-none focus:border-gmnimerah-500" />
                <div className="mt-2 flex justify-end gap-2"><button type="button" onClick={() => { setEditId(null); setEditIsi(""); }} disabled={memuatEdit} className="px-3 py-2 text-sm font-bold uppercase disabled:opacity-50">Batal</button><button type="button" onClick={simpanEdit} disabled={memuatEdit || editIsi.trim().length < 3} className="bg-gmnimerah-500 px-3 py-2 text-sm font-bold uppercase text-white disabled:opacity-50">{memuatEdit ? "Menyimpan..." : "Simpan"}</button></div>
              </div> : <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-hitam-800">{k.isi}</p>}
              <div className="mt-2 flex items-center justify-end"><TombolLapor id={k.id} />{milikSaya && <button type="button" onClick={() => { setEditId(k.id); setEditIsi(k.isi); setEror(null); }} className="ml-2 text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600 hover:underline">Edit</button>}</div>
            </li>;
          })}
        </ul>
      )}
      {hasMore && nextCursor && <div className="mt-6 flex justify-center"><button type="button" onClick={muatLebih} disabled={memuatLebih} className="border-2 border-hitam-900 px-6 py-2 font-mono text-[11px] font-bold uppercase tracking-widest hover:bg-hitam-900 hover:text-white disabled:opacity-50">{memuatLebih ? "Memuat..." : "Muat Lebih Banyak Komentar"}</button></div>}
      <FormKomentar slug={slug} login={login} namaAwal={login ? namaUser ?? "" : ""} />
    </section>
  );
}
