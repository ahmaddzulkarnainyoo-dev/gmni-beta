"use client";

import { useState } from "react";

type TagIsu = { id: string; nama: string };

export function PilihanFokusIsu({
  tagTersedia,
  fokusAwal,
  publikAwal,
}: {
  tagTersedia: TagIsu[];
  fokusAwal: TagIsu[];
  publikAwal: boolean;
}) {
  const [dipilih, setDipilih] = useState(fokusAwal.map((tag) => tag.id));
  const [publik, setPublik] = useState(publikAwal);
  const [memuat, setMemuat] = useState(false);
  const [status, setStatus] = useState<{ tipe: "sukses" | "error"; pesan: string } | null>(null);

  function ubahPilihan(id: string) {
    setStatus(null);
    if (dipilih.includes(id)) {
      setDipilih((sebelumnya) => sebelumnya.filter((item) => item !== id));
      return;
    }
    if (dipilih.length >= 5) {
      setStatus({ tipe: "error", pesan: "Pilih maksimal lima topik." });
      return;
    }
    setDipilih((sebelumnya) => [...sebelumnya, id]);
  }

  async function simpan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemuat(true);
    setStatus(null);
    try {
      const response = await fetch("/api/me/pengaturan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fokusIsuIds: dipilih,
          fokusIsuPublik: dipilih.length > 0 && publik,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok || !data?.ok) {
        setStatus({ tipe: "error", pesan: data?.error ?? "Fokus isu gagal disimpan." });
        return;
      }
      setPublik(dipilih.length > 0 && publik);
      setStatus({ tipe: "sukses", pesan: "Fokus isu berhasil disimpan." });
    } catch {
      setStatus({ tipe: "error", pesan: "Tidak dapat menghubungi server." });
    } finally {
      setMemuat(false);
    }
  }

  return (
    <section
      id="fokus-isu"
      aria-labelledby="fokus-isu-title"
      className="mt-6 border-2 border-hitam-900 bg-white p-5"
    >
      <h2 id="fokus-isu-title" className="font-serif text-xl font-extrabold text-hitam-900">
        Fokus isu
      </h2>
      <p className="mt-1 max-w-2xl text-sm leading-6 text-hitam-600">
        Pilih sampai lima topik agar saran kader lebih relevan. Pilihanmu privat secara default; jika dibagikan, topik tampil di profil dan dapat membantu kader lain menemukanmu.
      </p>

      {tagTersedia.length === 0 ? (
        <p className="mt-4 border border-dashed border-hitam-300 p-4 text-sm text-hitam-500">
          Belum ada topik yang tersedia. Coba lagi setelah tag editorial ditambahkan.
        </p>
      ) : (
        <form onSubmit={simpan}>
          <fieldset className="mt-4">
            <legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">
              Topik pilihan · {dipilih.length}/5
            </legend>
            <div className="flex flex-wrap gap-2">
              {tagTersedia.map((tag) => {
                const aktif = dipilih.includes(tag.id);
                return (
                  <label
                    key={tag.id}
                    className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm transition-colors ${
                      aktif
                        ? "border-hitam-900 bg-hitam-900 font-semibold text-white"
                        : "border-hitam-300 bg-white text-hitam-700 hover:border-hitam-900"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={aktif}
                      disabled={memuat || (!aktif && dipilih.length >= 5)}
                      onChange={() => ubahPilihan(tag.id)}
                      className="accent-gmnimerah-500"
                    />
                    {tag.nama}
                  </label>
                );
              })}
            </div>
          </fieldset>

          <label className="mt-4 flex max-w-2xl items-start gap-2 text-sm leading-6 text-hitam-700">
            <input
              type="checkbox"
              checked={publik && dipilih.length > 0}
              disabled={memuat || dipilih.length === 0}
              onChange={(event) => setPublik(event.target.checked)}
              className="mt-1 accent-gmnimerah-500"
            />
            <span>Tampilkan topik pilihan di profil publik saya.</span>
          </label>

          {status && (
            <p
              role={status.tipe === "error" ? "alert" : "status"}
              className={`mt-3 text-sm font-semibold ${
                status.tipe === "error" ? "text-gmnimerah-700" : "text-hitam-700"
              }`}
            >
              {status.pesan}
            </p>
          )}
          <button
            type="submit"
            disabled={memuat}
            className="mt-4 bg-gmnimerah-500 px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-600 disabled:opacity-50"
          >
            {memuat ? "Menyimpan..." : "Simpan fokus isu"}
          </button>
        </form>
      )}
    </section>
  );
}
