"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/ui/Spinner";

type StatusHasil = "idle" | "sukses" | "eror";

/** Apresiasi artikel satu kali per pembaca; API tetap kompatibel dengan data tepuk lama. */
export function TombolApresiasi({ artikelId }: { artikelId: string }) {
  const router = useRouter();
  const [total, setTotal] = useState<number | null>(null);
  const [saya, setSaya] = useState(0);
  const [memuat, setMemuat] = useState(false);
  const [eror, setEror] = useState<string | null>(null);
  const [masuk, setMasuk] = useState(true);
  const [hasil, setHasil] = useState<StatusHasil>("idle");

  useEffect(() => {
    let batal = false;
    (async () => {
      try {
        const res = await fetch(`/api/artikel/${artikelId}/apresiasi`, { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as { total?: number; saya?: number };
        if (!batal) {
          if (typeof data.total === "number") setTotal(data.total);
          if (typeof data.saya === "number") setSaya(data.saya);
        }
      } catch {
        /* Apresiasi bukan syarat untuk membaca artikel. */
      }
    })();
    return () => { batal = true; };
  }, [artikelId]);

  async function toggleApresiasi() {
    if (memuat) return;
    setMemuat(true);
    setEror(null);
    setHasil("idle");
    try {
      const res = await fetch(`/api/artikel/${artikelId}/apresiasi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saya > 0 ? { kurang: saya } : { tambah: 1 }),
      });
      const data = (await res.json()) as { total?: number; saya?: number; error?: string };
      if (res.status === 401) {
        setMasuk(false);
        return;
      }
      if (!res.ok) {
        setEror(data.error ?? "Apresiasi belum berhasil diperbarui.");
        setHasil("eror");
        return;
      }
      if (typeof data.total === "number") setTotal(data.total);
      if (typeof data.saya === "number") setSaya(data.saya);
      setHasil("sukses");
    } catch {
      setEror("Tidak dapat menghubungi server. Coba lagi.");
      setHasil("eror");
    } finally {
      setMemuat(false);
    }
  }

  if (!masuk) {
    return (
      <button
        type="button"
        onClick={() => router.push("/login")}
        className="article-appreciation-button"
      >
        <IkonApresiasi aktif={false} />
        <span>Masuk untuk mengapresiasi</span>
        {total !== null && <span className="article-action-count">{total.toLocaleString("id-ID")}</span>}
      </button>
    );
  }

  return (
    <span className="article-appreciation-wrap">
      <button
        type="button"
        onClick={toggleApresiasi}
        disabled={memuat}
        aria-pressed={saya > 0}
        aria-label={saya > 0 ? "Hapus apresiasi dari artikel" : "Apresiasi artikel"}
        className="article-appreciation-button"
      >
        {memuat ? <Spinner className="h-4 w-4" /> : <IkonApresiasi aktif={saya > 0} />}
        <span>{saya > 0 ? "Diapresiasi" : "Apresiasi"}</span>
        {total !== null && <span className="article-action-count">{total.toLocaleString("id-ID")}</span>}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {hasil === "sukses" ? (saya > 0 ? "Artikel diapresiasi. Terima kasih." : "Apresiasi dihapus.") : ""}
      </span>
      {eror && <span className="article-action-error" role="alert">{eror}</span>}
    </span>
  );
}

function IkonApresiasi({ aktif }: { aktif: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={aktif ? "currentColor" : "none"} className="h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 20.2 4.5 13A4.8 4.8 0 0 1 11.3 6l.7.8.7-.8a4.8 4.8 0 0 1 6.8 7L12 20.2Z" />
    </svg>
  );
}
