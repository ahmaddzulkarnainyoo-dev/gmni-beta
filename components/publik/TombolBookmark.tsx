"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/ToastProvider";

export function TombolBookmark({ artikelId, login }: { artikelId: string; login: boolean }) {
  const router = useRouter();
  const { tampilkan } = useToast();
  const [tersimpan, setTersimpan] = useState(false);
  const [memuat, setMemuat] = useState(login);

  useEffect(() => {
    if (!login) return;
    let batal = false;
    fetch(`/api/artikel/${artikelId}/bookmark`)
      .then((res) => res.json())
      .then((data: { tersimpan?: boolean }) => { if (!batal) setTersimpan(Boolean(data.tersimpan)); })
      .catch(() => undefined)
      .finally(() => { if (!batal) setMemuat(false); });
    return () => { batal = true; };
  }, [artikelId, login]);

  async function toggle() {
    if (!login) {
      tampilkan("Masuk untuk menyimpan artikel.", "error");
      router.push("/login");
      return;
    }
    setMemuat(true);
    try {
      const res = await fetch(`/api/artikel/${artikelId}/bookmark`, { method: tersimpan ? "DELETE" : "POST" });
      const data = (await res.json()) as { tersimpan?: boolean; error?: string };
      if (!res.ok) throw new Error(data.error ?? "Simpanan belum berhasil diperbarui.");
      setTersimpan(Boolean(data.tersimpan));
      tampilkan(data.tersimpan ? "Artikel disimpan." : "Artikel dihapus dari simpanan.");
    } catch (error) {
      tampilkan(error instanceof Error ? error.message : "Simpanan belum berhasil diperbarui.", "error");
    } finally {
      setMemuat(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={memuat}
      aria-pressed={tersimpan}
      aria-label={tersimpan ? "Hapus artikel dari simpanan" : "Simpan artikel"}
      className="article-bookmark-button"
    >
      <IkonBookmark aktif={tersimpan} />
      <span>{memuat ? "Memuat…" : tersimpan ? "Tersimpan" : "Simpan"}</span>
    </button>
  );
}

function IkonBookmark({ aktif }: { aktif: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill={aktif ? "currentColor" : "none"} className="h-4 w-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6.5 4.5h11v16l-5.5-3.8-5.5 3.8v-16Z" />
    </svg>
  );
}
