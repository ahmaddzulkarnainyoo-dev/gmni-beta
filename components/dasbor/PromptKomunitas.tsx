"use client";

import { useState } from "react";

type ResponsPrompt = {
  userId: string;
  isi: string;
  dibuatAt: string;
  nama: string;
  username: string | null;
  jumlahLaporan: number;
};

type Prompt = {
  id: string;
  pertanyaan: string;
  tutupAt: string;
  aktif: boolean;
  dibuatAt: string;
  responsSaya: string;
  responsSayaDisembunyikan: boolean;
  respons: ResponsPrompt[];
};

function waktuWib(iso: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeZone: "Asia/Jakarta",
  }).format(new Date(iso));
}

export function PromptKomunitas({
  ruangId,
  userId,
  ruangAktif,
  dapatKelola,
  dapatMenjawab,
  awal,
}: {
  ruangId: string;
  userId: string;
  ruangAktif: boolean;
  dapatKelola: boolean;
  dapatMenjawab: boolean;
  awal: Prompt[];
}) {
  const prompts = awal;
  const [pertanyaan, setPertanyaan] = useState("");
  const [responsSaya, setResponsSaya] = useState<Record<string, string>>(
    Object.fromEntries(awal.map((item) => [item.id, item.responsSaya])),
  );
  const [memuat, setMemuat] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const [responsDilaporkan, setResponsDilaporkan] = useState<string[]>([]);

  const promptAktif = ruangAktif
    ? prompts.find((item) => item.aktif)
    : undefined;
  const riwayat = prompts.filter((item) => item.id !== promptAktif?.id);

  async function terbitkan(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMemuat("terbit");
    setEror(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal menerbitkan prompt.");
        return;
      }
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function kirimRespons(event: React.FormEvent<HTMLFormElement>, item: Prompt) {
    event.preventDefault();
    const isi = responsSaya[item.id]?.trim() ?? "";
    if (isi.length < 3) {
      setEror("Respons minimal 3 karakter.");
      return;
    }
    setMemuat(item.id);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(`/api/komunitas/${ruangId}/prompt/${item.id}/respons`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isi }),
      });
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal mengirim respons.");
        return;
      }
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function laporkanRespons(item: Prompt, respons: ResponsPrompt) {
    const kunci = `${item.id}:${respons.userId}`;
    setMemuat(kunci);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(
        `/api/komunitas/${ruangId}/prompt/${item.id}/respons/${respons.userId}`,
        { method: "POST" },
      );
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal mengirim laporan.");
        return;
      }
      setResponsDilaporkan((sebelumnya) => [...sebelumnya, kunci]);
      setPesan("Laporan diterima dan akan ditinjau moderator.");
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  async function hapusRespons(item: Prompt, respons: ResponsPrompt) {
    const milikSaya = respons.userId === userId;
    const aksi = milikSaya ? "Hapus respons Anda?" : "Sembunyikan respons ini dari anggota ruang?";
    if (!confirm(aksi)) return;
    const kunci = `${item.id}:${respons.userId}`;
    setMemuat(kunci);
    setEror(null);
    setPesan(null);
    try {
      const response = await fetch(
        `/api/komunitas/${ruangId}/prompt/${item.id}/respons/${respons.userId}`,
        { method: "DELETE" },
      );
      const data = (await response.json()) as { error?: string; ok?: boolean };
      if (!response.ok || !data.ok) {
        setEror(data.error ?? "Gagal menghapus respons.");
        return;
      }
      window.location.reload();
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
    } finally {
      setMemuat(null);
    }
  }

  function kartuPrompt(item: Prompt, terbuka: boolean) {
    const punyaRespons = item.responsSaya.length > 0;
    return (
      <article key={item.id} className="border-2 border-hitam-900 bg-white p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700">
              {terbuka ? "Prompt pekan ini" : `Prompt · ${waktuWib(item.dibuatAt)}`}
            </p>
            <h3 className="mt-1 font-serif text-lg font-bold text-hitam-900">{item.pertanyaan}</h3>
          </div>
          <span className="shrink-0 border border-hitam-300 px-2 py-1 font-mono text-[10px] text-hitam-600">
            {terbuka ? `Sampai ${waktuWib(item.tutupAt)}` : "Ditutup"}
          </span>
        </div>

        {terbuka && item.responsSayaDisembunyikan && (
          <p className="mt-3 border-l-2 border-gmnimerah-600 pl-3 text-xs text-gmnimerah-700">
            Respons Anda disembunyikan moderator. Hubungi moderator ruang jika perlu menindaklanjutinya.
          </p>
        )}
        {terbuka && dapatMenjawab && ruangAktif && !item.responsSayaDisembunyikan && (
          <form onSubmit={(event) => void kirimRespons(event, item)} className="mt-4 space-y-2">
            <label htmlFor={`respons-prompt-${item.id}`} className="block text-xs font-bold text-hitam-700">
              {punyaRespons ? "Ubah respons Anda" : "Bagikan pemikiran Anda"}
            </label>
            <textarea
              id={`respons-prompt-${item.id}`}
              required
              minLength={3}
              maxLength={1000}
              rows={3}
              value={responsSaya[item.id] ?? ""}
              onChange={(event) =>
                setResponsSaya((sebelumnya) => ({ ...sebelumnya, [item.id]: event.target.value }))
              }
              className="w-full border-2 border-hitam-900 bg-kertas-100 px-3 py-2 text-sm"
              placeholder="Tulis respons yang membantu percakapan tetap saling menghargai."
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-hitam-500">
                Terlihat oleh anggota/pengelola ruang · maks. 1.000 karakter
              </p>
              <button
                type="submit"
                disabled={memuat !== null || !ruangAktif}
                className="min-h-10 bg-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
              >
                {memuat === item.id ? "Menyimpan…" : punyaRespons ? "Simpan perubahan" : "Kirim respons"}
              </button>
            </div>
          </form>
        )}

        {terbuka && !dapatMenjawab && ruangAktif && (
          <p className="mt-3 text-xs text-hitam-500">Bergabung sebagai anggota untuk menjawab prompt.</p>
        )}
        {terbuka && !ruangAktif && (
          <p className="mt-3 text-xs text-hitam-500">Ruang ditutup; respons baru tidak tersedia.</p>
        )}
        {!terbuka && punyaRespons && (
          <p className="mt-3 whitespace-pre-wrap border-l-2 border-gmnimerah-500 pl-3 text-sm text-hitam-700">
            Respons Anda: {item.responsSaya}
          </p>
        )}

        <div className="mt-4 border-t border-hitam-200 pt-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500">
            Respons anggota
          </p>
          {item.respons.length === 0 ? (
            <p className="mt-2 text-sm text-hitam-500">Belum ada respons yang ditampilkan.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {item.respons.map((respons) => (
                <li key={respons.userId} className="border-l-2 border-hitam-300 pl-3">
                  <p className="text-xs font-bold text-hitam-700">
                    {respons.userId === userId ? "Anda" : respons.nama}
                    {respons.username && respons.userId !== userId && (
                      <span className="ml-1 font-normal text-hitam-500">@{respons.username}</span>
                    )}
                    <span className="ml-2 font-normal text-hitam-400">{waktuWib(respons.dibuatAt)}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-hitam-700">{respons.isi}</p>
                  <div className="mt-1 flex flex-wrap gap-3">
                    {respons.userId === userId ? (
                      <button
                        type="button"
                        onClick={() => void hapusRespons(item, respons)}
                        disabled={memuat !== null}
                        className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-500 hover:text-gmnimerah-700 disabled:opacity-50"
                      >
                        Hapus respons
                      </button>
                    ) : dapatKelola && respons.jumlahLaporan > 0 ? (
                      <>
                        <span className="font-mono text-[10px] text-gmnimerah-700">
                          {respons.jumlahLaporan} laporan
                        </span>
                        <button
                          type="button"
                          onClick={() => void hapusRespons(item, respons)}
                          disabled={memuat !== null}
                          className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:underline disabled:opacity-50"
                        >
                          Sembunyikan respons
                        </button>
                      </>
                    ) : respons.userId !== userId && (
                      <button
                        type="button"
                        onClick={() => void laporkanRespons(item, respons)}
                        disabled={
                          memuat !== null ||
                          responsDilaporkan.includes(`${item.id}:${respons.userId}`)
                        }
                        className="font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-400 hover:text-gmnimerah-700 disabled:opacity-50"
                      >
                        {responsDilaporkan.includes(`${item.id}:${respons.userId}`) ? "Dilaporkan" : "Lapor"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {item.respons.length === 20 && (
            <p className="mt-2 text-xs text-hitam-500">Menampilkan hingga 20 respons.</p>
          )}
        </div>
      </article>
    );
  }

  return (
    <section aria-labelledby="judul-prompt-komunitas" className="mb-8">
      <div className="mb-3 border-b-2 border-hitam-900 pb-2">
        <p className="font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-600">
          Percakapan pekanan
        </p>
        <h2 id="judul-prompt-komunitas" className="font-serif text-2xl font-bold text-hitam-900">
          Prompt komunitas
        </h2>
        <p className="mt-1 text-xs text-hitam-500">
          Satu pertanyaan tiap pekan untuk memantik percakapan. Respons hanya terlihat oleh anggota/pengelola ruang.
        </p>
      </div>

      {eror && <p role="alert" className="mb-3 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">{eror}</p>}
      {pesan && <p role="status" className="mb-3 border border-hitam-300 bg-white px-3 py-2 text-sm font-semibold text-hitam-800">{pesan}</p>}
      {dapatKelola && ruangAktif && !promptAktif && (
        <form onSubmit={terbitkan} className="mb-4 space-y-3 border-2 border-hitam-900 bg-kertas-100 p-4">
          <div>
            <h3 className="font-serif text-lg font-bold text-hitam-900">Terbitkan prompt pekan ini</h3>
            <p className="mt-1 text-xs text-hitam-500">Prompt terbuka selama 7 hari. Respons anggota bisa diedit sampai prompt ditutup.</p>
          </div>
          <label htmlFor="prompt-komunitas-baru" className="block text-xs font-bold text-hitam-700">
            Pertanyaan
            <textarea
              id="prompt-komunitas-baru"
              required
              minLength={8}
              maxLength={240}
              rows={2}
              value={pertanyaan}
              onChange={(event) => setPertanyaan(event.target.value)}
              className="mt-1 w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm font-normal"
              placeholder="Contoh: Perubahan apa yang paling dibutuhkan di lingkungan kampusmu?"
            />
          </label>
          <button
            type="submit"
            disabled={memuat !== null}
            className="min-h-10 bg-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-white disabled:opacity-50"
          >
            {memuat === "terbit" ? "Menerbitkan…" : "Terbitkan prompt"}
          </button>
        </form>
      )}

      {promptAktif ? (
        <div className="space-y-4">{kartuPrompt(promptAktif, ruangAktif)}</div>
      ) : !dapatKelola && prompts.length === 0 ? (
        <p className="border border-dashed border-hitam-300 bg-white p-5 text-sm text-hitam-500">
          Belum ada prompt pekan ini. Moderator ruang akan menerbitkannya.
        </p>
      ) : null}

      {riwayat.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-600">
            Prompt sebelumnya ({riwayat.length})
          </summary>
          <div className="mt-3 space-y-4">{riwayat.map((item) => kartuPrompt(item, false))}</div>
        </details>
      )}
    </section>
  );
}
