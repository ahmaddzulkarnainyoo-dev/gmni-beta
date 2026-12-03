"use client";

import { useState } from "react";

type PilihanPolling = {
  id: string;
  teks: string;
  jumlahSuara: number;
};

type JajakPendapat = {
  id: string;
  pertanyaan: string;
  tutupAt: string;
  terbuka: boolean;
  pilihanSayaId: string | null;
  pilihan: PilihanPolling[];
};

function waktuWib(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function PollingKomunitas({
  ruangId,
  ruangAktif,
  dapatKelola,
  dapatMemilih,
  awal,
}: {
  ruangId: string;
  ruangAktif: boolean;
  dapatKelola: boolean;
  dapatMemilih: boolean;
  awal: JajakPendapat[];
}) {
  const [polling, setPolling] = useState(awal);
  const [pertanyaan, setPertanyaan] = useState("");
  const [pilihanBaru, setPilihanBaru] = useState(["", ""]);
  const [pilihanTerpilih, setPilihanTerpilih] = useState<Record<string, string>>(
    Object.fromEntries(awal.map((item) => [item.id, item.pilihanSayaId ?? ""])),
  );
  const [memuat, setMemuat] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);

  function ubahPilihanBaru(index: number, teks: string) {
    setPilihanBaru((sebelumnya) => sebelumnya.map((item, i) => i === index ? teks : item));
  }

  async function buatPolling(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemuat("buat");
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/jajak-pendapat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan, pilihan: pilihanBaru }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal membuat polling.");
        return;
      }
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function kirimSuara(event: React.FormEvent<HTMLFormElement>, item: JajakPendapat) {
    event.preventDefault();
    const pilihanId = pilihanTerpilih[item.id];
    if (!pilihanId) {
      setEror("Pilih satu jawaban sebelum mengirim suara.");
      return;
    }
    setMemuat(item.id);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(
        `/api/komunitas/${ruangId}/jajak-pendapat/${item.id}/suara`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pilihanId }),
        },
      );
      const data = (await response.json()) as {
        error?: string;
        ok?: boolean;
        pilihan?: PilihanPolling[];
      };
      if (!response.ok || !data.ok || !data.pilihan) {
        setEror(data.error ?? "Gagal menyimpan suara.");
        return;
      }
      setPolling((items) =>
        items.map((current) =>
          current.id === item.id
            ? { ...current, pilihanSayaId: pilihanId, pilihan: data.pilihan ?? current.pilihan }
            : current,
        ),
      );
      setPesan("Suara tersimpan. Pilihan dapat diubah sampai polling ditutup.");
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  return (
    <section aria-labelledby="judul-polling-komunitas" className="mb-8">
      <div className="mb-3 border-b-2 border-hitam-900 pb-2">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Suara anggota
        </p>
        <h2 id="judul-polling-komunitas" className="font-serif text-2xl font-bold text-hitam-900">
          Polling komunitas
        </h2>
        <p className="mt-1 text-xs text-hitam-500">
          Satu suara per anggota. Hasil agregat muncul setelah memilih atau polling ditutup; identitas pemilih tidak ditampilkan.
        </p>
      </div>

      {eror && <p role="alert" className="mb-3 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {pesan && <p role="status" className="mb-3 border border-hitam-300 bg-white px-3 py-2 text-sm font-semibold text-hitam-800">{pesan}</p>}

      {dapatKelola && ruangAktif && (
        <form onSubmit={buatPolling} className="mb-5 space-y-3 border-2 border-hitam-900 bg-kertas-100 p-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-hitam-900">Buat polling</h3>
            <p className="mt-1 text-xs text-hitam-500">Polling berjalan selama 7 hari dan memiliki 2–6 pilihan.</p>
          </div>
          <label className="block text-xs font-bold text-hitam-700">
            Pertanyaan
            <input
              required
              minLength={8}
              maxLength={180}
              value={pertanyaan}
              onChange={(event) => setPertanyaan(event.target.value)}
              className="mt-1 min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm font-normal"
              placeholder="Contoh: Isu apa yang perlu kita bahas berikutnya?"
            />
          </label>
          <div className="space-y-2">
            {pilihanBaru.map((teks, index) => (
              <div key={index} className="flex items-center gap-2">
                <label htmlFor={`pilihan-polling-${index}`} className="sr-only">
                  Pilihan {index + 1}
                </label>
                <input
                  id={`pilihan-polling-${index}`}
                  required
                  minLength={1}
                  maxLength={80}
                  value={teks}
                  onChange={(event) => ubahPilihanBaru(index, event.target.value)}
                  className="min-h-11 w-full border-2 border-hitam-900 bg-white px-3 text-sm"
                  placeholder={`Pilihan ${index + 1}`}
                />
                {pilihanBaru.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Hapus pilihan ${index + 1}`}
                    onClick={() => setPilihanBaru((items) => items.filter((_, i) => i !== index))}
                    className="min-h-10 border border-hitam-300 px-3 text-sm text-hitam-700 hover:bg-white"
                  >
                    Hapus
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {pilihanBaru.length < 6 && (
              <button
                type="button"
                onClick={() => setPilihanBaru((items) => [...items, ""])}
                className="min-h-10 border border-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-900"
              >
                Tambah pilihan
              </button>
            )}
            <button
              type="submit"
              disabled={memuat !== null || !ruangAktif}
              className="min-h-10 bg-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
            >
              {memuat === "buat" ? "Menyimpan…" : "Terbitkan polling"}
            </button>
          </div>
        </form>
      )}

      {polling.length === 0 ? (
        <p className="border border-dashed border-hitam-300 bg-white p-5 text-sm text-hitam-500">
          Belum ada polling. Moderator dapat membuka jajak pendapat saat ada topik yang perlu diputuskan bersama.
        </p>
      ) : (
        <ul className="space-y-4">
          {polling.map((item) => {
            const jumlahSuara = item.pilihan.reduce((total, pilihan) => total + pilihan.jumlahSuara, 0);
            const sudahMemilih = item.pilihanSayaId !== null;
            const tampilkanHasil = !item.terbuka || !ruangAktif || sudahMemilih;
            const pilihanId = pilihanTerpilih[item.id] ?? "";
            const bisaKirim = dapatMemilih && ruangAktif && item.terbuka && Boolean(pilihanId) && pilihanId !== item.pilihanSayaId;
            return (
              <li key={item.id} className="border-2 border-hitam-900 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <h3 className="font-serif text-lg font-bold text-hitam-900">{item.pertanyaan}</h3>
                  <span className="shrink-0 border border-hitam-300 px-2 py-1 font-mono text-[10px] text-hitam-600">
                    {!ruangAktif ? "Ruang tidak aktif" : item.terbuka ? "Berakhir" : "Ditutup"}
                    {ruangAktif && <> · {waktuWib(item.tutupAt)} WIB</>}
                  </span>
                </div>
                <p className="mt-1 text-xs text-hitam-500">
                  {tampilkanHasil
                    ? `${jumlahSuara} suara masuk`
                    : dapatMemilih
                      ? "Pilih jawaban untuk melihat hasil."
                      : "Hasil ditampilkan setelah polling ditutup."}
                </p>
                <form onSubmit={(event) => void kirimSuara(event, item)} className="mt-4 space-y-3">
                  <fieldset disabled={!dapatMemilih || !ruangAktif || !item.terbuka || memuat === item.id}>
                    <legend className="sr-only">Pilih satu jawaban</legend>
                    <ul className="space-y-3">
                      {item.pilihan.map((pilihan) => {
                        const persen = jumlahSuara === 0
                          ? 0
                          : Math.round((pilihan.jumlahSuara / jumlahSuara) * 100);
                        return (
                          <li key={pilihan.id}>
                            <label
                              htmlFor={`poll-${item.id}-${pilihan.id}`}
                              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-sm border px-3 py-2 text-sm ${
                                pilihanId === pilihan.id ? "border-gmnimerah-600 bg-gmnimerah-50" : "border-hitam-300"
                              }`}
                            >
                              <input
                                id={`poll-${item.id}-${pilihan.id}`}
                                type="radio"
                                name={`poll-${item.id}`}
                                value={pilihan.id}
                                checked={pilihanId === pilihan.id}
                                onChange={() => setPilihanTerpilih((items) => ({ ...items, [item.id]: pilihan.id }))}
                              />
                              <span className="flex-1 font-semibold text-hitam-900">{pilihan.teks}</span>
                              {tampilkanHasil && (
                                <span className="font-mono text-xs text-hitam-600">{pilihan.jumlahSuara} · {persen}%</span>
                              )}
                            </label>
                            {tampilkanHasil && (
                              <div
                                role="progressbar"
                                aria-label={`Hasil untuk ${pilihan.teks}`}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-valuenow={persen}
                                className="mt-1 h-1.5 bg-hitam-100"
                              >
                                <div className="h-full bg-gmnimerah-500" style={{ width: `${persen}%` }} />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </fieldset>
                  {dapatMemilih && ruangAktif && item.terbuka && (
                    <button
                      type="submit"
                      disabled={!bisaKirim || memuat !== null}
                      className="min-h-10 bg-hitam-900 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
                    >
                      {memuat === item.id
                        ? "Menyimpan…"
                        : sudahMemilih
                          ? "Ubah pilihan"
                          : "Kirim suara"}
                    </button>
                  )}
                  {!dapatMemilih && ruangAktif && item.terbuka && (
                    <p className="text-xs text-hitam-500">Bergabung sebagai anggota untuk memberikan suara.</p>
                  )}
                  {sudahMemilih && ruangAktif && item.terbuka && (
                    <p className="text-xs text-hitam-500">Pilihan Anda dapat diubah sampai polling ditutup.</p>
                  )}
                  {sudahMemilih && (!ruangAktif || !item.terbuka) && (
                    <p className="text-xs text-hitam-500">Suara Anda tercatat dalam hasil agregat polling.</p>
                  )}
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
