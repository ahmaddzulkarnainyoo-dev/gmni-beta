"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function TombolBlokir({
  username,
  namaLengkap,
  diblokirAwal = false,
  onChange,
}: {
  username: string;
  namaLengkap: string;
  diblokirAwal?: boolean;
  onChange?: (diblokir: boolean) => void;
}) {
  const router = useRouter();
  const [diblokir, setDiblokir] = useState(diblokirAwal);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);

  async function ubahStatus() {
    if (memuat) return;
    if (!diblokir && !window.confirm(
      `Blokir ${namaLengkap}? Suara, follow, dan DM antar kalian akan dibatasi. Riwayat pesan tidak dihapus.`,
    )) {
      return;
    }

    setMemuat(true);
    setEror(null);
    try {
      const res = await fetch(`/api/kader/blokir/${encodeURIComponent(username)}`, {
        method: diblokir ? "DELETE" : "POST",
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; diblokir?: boolean; error?: string }
        | null;
      if (!res.ok || !data?.ok) {
        setEror(data?.error ?? "Perubahan blokir gagal disimpan.");
        return;
      }

      const statusBaru = Boolean(data.diblokir);
      setDiblokir(statusBaru);
      onChange?.(statusBaru);
      if (statusBaru) router.refresh();
    } catch {
      setEror("Tidak dapat menghubungi server.");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={ubahStatus}
        disabled={memuat}
        aria-pressed={diblokir}
        className={
          diblokir
            ? "border border-hitam-500 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-hitam-700 hover:bg-hitam-100 disabled:opacity-50"
            : "border border-gmnimerah-600 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-widest text-gmnimerah-700 hover:bg-gmnimerah-50 disabled:opacity-50"
        }
      >
        {memuat ? "Memproses..." : diblokir ? "Buka blokir" : "Blokir kader"}
      </button>
      {eror && <p role="alert" className="mt-1 text-xs font-semibold text-gmnimerah-700">{eror}</p>}
    </div>
  );
}
