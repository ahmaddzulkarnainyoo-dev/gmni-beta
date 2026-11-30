"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/Spinner";

export type NilaiTampilan = {
  namaSitus: string;
  tagline: string | null;
  emailKontak: string | null;
  waKontak: string | null;
  maintenanceMode: boolean;
  maintenancePesan: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  warnaPrima: string | null;
  warnaAksen: string | null;
  dariDb: boolean;
};

/** PanelTampilanSitus — pengaturan tampilan & branding (logo, favicon, warna tema). */
export function PanelTampilanSitus({ awal }: { awal: NilaiTampilan }) {
  const router = useRouter();
  const [logoUrl, setLogoUrl] = useState(awal.logoUrl ?? "");
  const [faviconUrl, setFaviconUrl] = useState(awal.faviconUrl ?? "");
  const [warnaPrima, setWarnaPrima] = useState(awal.warnaPrima ?? "");
  const [warnaAksen, setWarnaAksen] = useState(awal.warnaAksen ?? "");
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState<string | null>(null);
  const [eror, setEror] = useState<string | null>(null);

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMemuat(true);
    setPesan(null);
    setEror(null);
    try {
      const res = await fetch("/api/admin/pengaturan-situs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logoUrl: logoUrl.trim() || null,
          faviconUrl: faviconUrl.trim() || null,
          warnaPrima: warnaPrima.trim() || null,
          warnaAksen: warnaAksen.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setEror(data.error ?? `Gagal menyimpan (kode ${res.status}).`);
        return;
      }
      setPesan("Pengaturan tampilan tersimpan.");
      router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <form onSubmit={simpan} className="mt-3 border-2 border-hitam-900 bg-white p-5">
      {!awal.dariDb && (
        <p className="mb-3 border border-hitam-300 bg-kertas-100 px-3 py-2 text-xs text-hitam-600">
          Belum ada konfigurasi tersimpan — simpan sekali untuk mengisi tabel
          PengaturanSitus.
        </p>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            URL Logo Situs
          </span>
          <input
            type="url"
            value={logoUrl}
            onChange={(e) => setLogoUrl(e.target.value)}
            className="w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-500"
            placeholder="https://storage.contoh.id/logo-marhaen.png"
          />
          <p className="mt-1 text-xs text-hitam-500">
            URL publik logo (object storage / Supabase / Vercel Blob). Kosongkan
            untuk menggunakan teks nama situs.
          </p>
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            URL Favicon
          </span>
          <input
            type="url"
            value={faviconUrl}
            onChange={(e) => setFaviconUrl(e.target.value)}
            className="w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-500"
            placeholder="https://storage.contoh.id/favicon.ico"
          />
          <p className="mt-1 text-xs text-hitam-500">
            URL ikon tab browser (16×16 atau 32×32 px). Kosongkan untuk default.
          </p>
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            Warna Tema Prima
          </span>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={warnaPrima || "#C41E3A"}
              onChange={(e) => setWarnaPrima(e.target.value)}
              className="h-10 w-12 border-2 border-hitam-900 cursor-pointer bg-transparent"
            />
            <input
              type="text"
              value={warnaPrima}
              onChange={(e) => setWarnaPrima(e.target.value)}
              className="w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-500 font-mono"
              placeholder="#C41E3A"
            />
          </div>
          <p className="mt-1 text-xs text-hitam-500">
            Warna utama untuk tombol, aksen, dan elemen interaktif. Format hex
            (mis. #C41E3A).
          </p>
        </label>
        <label className="block">
          <span className="mb-1 block font-mono text-[11px] font-bold uppercase tracking-widest text-hitam-600">
            Warna Aksen
          </span>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={warnaAksen || "#000000"}
              onChange={(e) => setWarnaAksen(e.target.value)}
              className="h-10 w-12 border-2 border-hitam-900 cursor-pointer bg-transparent"
            />
            <input
              type="text"
              value={warnaAksen}
              onChange={(e) => setWarnaAksen(e.target.value)}
              className="w-full border-2 border-hitam-900 bg-white px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-500 font-mono"
              placeholder="#000000"
            />
          </div>
          <p className="mt-1 text-xs text-hitam-500">
            Warna sekunder untuk teks penting, border, dan highlight. Format hex
            (mis. #000000).
          </p>
        </label>
      </div>
      {pesan && (
        <p role="status" className="mt-3 border-2 border-hitam-900 bg-kertas-200 px-3 py-2 text-sm font-semibold text-hitam-800">
          {pesan}
        </p>
      )}
      {eror && (
        <p role="alert" className="mt-3 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700">
          {eror}
        </p>
      )}
      <button
        type="submit"
        disabled={memuat}
        className="mt-4 inline-flex items-center gap-2 bg-gmnimerah-500 px-6 py-2.5 font-sans text-sm font-bold uppercase tracking-wide text-white transition-colors hover:bg-gmnimerah-600 disabled:opacity-50"
      >
        {memuat && <Spinner />} Simpan Tampilan
      </button>
    </form>
  );
}