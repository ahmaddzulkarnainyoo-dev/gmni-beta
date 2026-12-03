"use client";

import { useState } from "react";

type PilihanTag = { id: string; nama: string };
type PilihanModerator = { id: string; nama: string; username: string };
type RuangAdmin = {
  id: string;
  nama: string;
  deskripsi: string;
  aturan: string;
  aktif: boolean;
  tagId: string;
  tagNama: string;
  moderatorId: string;
  moderatorNama: string;
  moderatorUsername: string;
  jumlahAnggota: number;
};

type FormRuang = {
  nama: string;
  deskripsi: string;
  aturan: string;
  tagId: string;
  moderatorId: string;
  aktif: boolean;
};

const KOSONG: FormRuang = {
  nama: "",
  deskripsi: "",
  aturan: "",
  tagId: "",
  moderatorId: "",
  aktif: true,
};

export function PanelKelolaKomunitas({
  tags,
  moderators,
  ruang,
}: {
  tags: PilihanTag[];
  moderators: PilihanModerator[];
  ruang: RuangAdmin[];
}) {
  const [form, setForm] = useState<FormRuang>(KOSONG);
  const [editId, setEditId] = useState<string | null>(null);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  function mulaiEdit(item: RuangAdmin) {
    setEditId(item.id);
    setForm({
      nama: item.nama,
      deskripsi: item.deskripsi,
      aturan: item.aturan,
      tagId: item.tagId,
      moderatorId: item.moderatorId,
      aktif: item.aktif,
    });
    setEror(null);
    setPesan(null);
  }

  function batalEdit() {
    setEditId(null);
    setForm(KOSONG);
    setEror(null);
  }

  async function simpan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemuat(true);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(
        editId ? `/api/admin/komunitas/${editId}` : "/api/admin/komunitas",
        {
          method: editId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        },
      );
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Perubahan ruang komunitas gagal disimpan.");
        return;
      }
      setPesan(editId ? "Pengaturan ruang diperbarui." : "Ruang komunitas dibuat.");
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <form onSubmit={simpan} className="space-y-4 border-2 border-hitam-900 bg-kertas-100 p-4">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-700">
            {editId ? "Ubah ruang isu" : "Buka ruang isu"}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-hitam-500">
            Setiap ruang harus punya tag, tujuan, aturan, dan moderator aktif. Satu tag hanya bisa
            memiliki satu ruang.
          </p>
        </div>
        <label className="block text-xs font-bold text-hitam-700">
          Nama ruang
          <input
            required
            minLength={3}
            maxLength={80}
            value={form.nama}
            onChange={(event) => setForm({ ...form, nama: event.target.value })}
            className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
          />
        </label>
        {!editId && (
          <label className="block text-xs font-bold text-hitam-700">
            Tag isu
            <select
              required
              value={form.tagId}
              onChange={(event) => setForm({ ...form, tagId: event.target.value })}
              className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
            >
              <option value="">Pilih tag editorial</option>
              {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.nama}</option>)}
            </select>
          </label>
        )}
        <label className="block text-xs font-bold text-hitam-700">
          Moderator
          <select
            required
            value={form.moderatorId}
            onChange={(event) => setForm({ ...form, moderatorId: event.target.value })}
            className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
          >
            <option value="">Pilih kader aktif</option>
            {moderators.map((moderator) => (
              <option key={moderator.id} value={moderator.id}>
                {moderator.nama} (@{moderator.username})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-xs font-bold text-hitam-700">
          Tujuan dan fokus ruang
          <textarea
            required
            minLength={20}
            maxLength={500}
            rows={3}
            value={form.deskripsi}
            onChange={(event) => setForm({ ...form, deskripsi: event.target.value })}
            className="mt-1 w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
        <label className="block text-xs font-bold text-hitam-700">
          Aturan ruang
          <textarea
            required
            minLength={10}
            maxLength={1000}
            rows={4}
            value={form.aturan}
            onChange={(event) => setForm({ ...form, aturan: event.target.value })}
            className="mt-1 w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-normal"
          />
        </label>
        {editId && (
          <label className="flex items-center gap-2 text-sm font-semibold text-hitam-700">
            <input
              type="checkbox"
              checked={form.aktif}
              onChange={(event) => setForm({ ...form, aktif: event.target.checked })}
              className="h-4 w-4 accent-gmnimerah-600"
            />
            Ruang aktif dan bisa diikuti
          </label>
        )}
        {eror && <p role="alert" className="text-sm font-semibold text-gmnimerah-700">{eror}</p>}
        {pesan && <p role="status" className="text-sm font-semibold text-hitam-700">{pesan}</p>}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={memuat || moderators.length === 0 || (!editId && tags.length === 0)}
            className="min-h-11 bg-gmnimerah-600 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-700 disabled:opacity-50"
          >
            {memuat ? "Menyimpan…" : editId ? "Simpan perubahan" : "Buat ruang"}
          </button>
          {editId && (
            <button
              type="button"
              onClick={batalEdit}
              className="min-h-11 border-2 border-hitam-900 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-900"
            >
              Batal
            </button>
          )}
        </div>
        {moderators.length === 0 && (
          <p className="text-xs text-gmnimerah-700">Belum ada kader aktif yang dapat dipilih sebagai moderator.</p>
        )}
        {!editId && tags.length === 0 && (
          <p className="text-xs text-hitam-500">Semua tag sudah memiliki ruang aktif atau nonaktif.</p>
        )}
      </form>

      <section aria-labelledby="daftar-ruang" className="space-y-3">
        <h2 id="daftar-ruang" className="font-serif text-xl font-bold text-hitam-900">Ruang yang dikelola</h2>
        {ruang.length === 0 ? (
          <p className="border border-hitam-300 bg-white p-4 text-sm text-hitam-500">Belum ada ruang komunitas.</p>
        ) : (
          <ul className="space-y-2">
            {ruang.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 border border-hitam-300 bg-white p-3">
                <div>
                  <p className="font-semibold text-hitam-900">{item.nama}</p>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-wide text-hitam-500">
                    {item.tagNama} · Moderator @{item.moderatorUsername} · {item.jumlahAnggota} anggota · {item.aktif ? "Aktif" : "Nonaktif"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => mulaiEdit(item)}
                  className="border border-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-kertas-200"
                >
                  Kelola
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
