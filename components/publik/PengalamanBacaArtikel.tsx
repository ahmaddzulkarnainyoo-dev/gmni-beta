"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type Heading = { id: string; teks: string; level: 2 | 3 };
type Ukuran = "normal" | "besar";
type Font = "serif" | "sans";

function slugHeading(teks: string, indeks: number): string {
  const slug = teks.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
  return `bagian-${slug || indeks + 1}`;
}

export function PengalamanBacaArtikel({ children }: { children: ReactNode }) {
  const artikelRef = useRef<HTMLElement>(null);
  const [progres, setProgres] = useState(0);
  const [heading, setHeading] = useState<Heading[]>([]);
  const [ukuran, setUkuran] = useState<Ukuran>("normal");
  const [font, setFont] = useState<Font>("serif");
  const [gelap, setGelap] = useState(false);
  const [berbicara, setBerbicara] = useState(false);
  const [ttsTersedia, setTtsTersedia] = useState(false);

  useEffect(() => {
    const elemen = artikelRef.current;
    if (!elemen) return;
    const ids = new Set<string>();
    const hasil: Heading[] = [];
    elemen.querySelectorAll<HTMLElement>("h2, h3").forEach((node, indeks) => {
      const teks = node.textContent?.trim() ?? "";
      if (!teks) return;
      const dasar = slugHeading(teks, indeks);
      let id = dasar;
      let nomor = 2;
      while (ids.has(id)) id = `${dasar}-${nomor++}`;
      ids.add(id);
      node.id = id;
      hasil.push({ id, teks, level: node.tagName === "H3" ? 3 : 2 });
    });
    setHeading(hasil);
    setTtsTersedia("speechSynthesis" in window && "SpeechSynthesisUtterance" in window);
  }, []);

  useEffect(() => {
    let frame = 0;
    const hitung = () => {
      const elemen = artikelRef.current;
      if (elemen) {
        const batas = elemen.getBoundingClientRect();
        const awal = window.scrollY + batas.top;
        const tinggi = Math.max(elemen.offsetHeight - window.innerHeight, 1);
        setProgres(Math.min(100, Math.max(0, ((window.scrollY - awal) / tinggi) * 100)));
      }
      frame = 0;
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(hitung); };
    hitung();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const kelas = useMemo(() => [
    "reader-shell",
    `reader-size-${ukuran}`,
    `reader-font-${font}`,
    gelap ? "reader-dark" : "",
  ].filter(Boolean).join(" "), [font, gelap, ukuran]);

  function toggleTts() {
    if (!ttsTersedia) return;
    if (berbicara) {
      window.speechSynthesis.cancel();
      setBerbicara(false);
      return;
    }
    const teks = artikelRef.current?.querySelector(".konten-artikel")?.textContent?.trim();
    if (!teks) return;
    const ucapan = new SpeechSynthesisUtterance(teks);
    ucapan.lang = "id-ID";
    ucapan.onend = () => setBerbicara(false);
    ucapan.onerror = () => setBerbicara(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(ucapan);
    setBerbicara(true);
  }

  return <div className={kelas}>
    <div className="reader-progress" aria-hidden="true"><span style={{ width: `${progres}%` }} /></div>
    <div className="reader-toolbar" aria-label="Pengaturan baca">
      <div className="flex flex-wrap items-center gap-2">
        <span className="reader-toolbar-label">Atur baca</span>
        <div className="reader-control-group" aria-label="Ukuran teks">
          <button type="button" onClick={() => setUkuran("normal")} aria-pressed={ukuran === "normal"}>A</button>
          <button type="button" onClick={() => setUkuran("besar")} aria-pressed={ukuran === "besar"}>A<sup>+</sup></button>
        </div>
        <div className="reader-control-group" aria-label="Jenis huruf">
          <button type="button" onClick={() => setFont("serif")} aria-pressed={font === "serif"} className="font-serif">Serif</button>
          <button type="button" onClick={() => setFont("sans")} aria-pressed={font === "sans"}>Sans</button>
        </div>
        <button type="button" className="reader-control-button" onClick={() => setGelap((nilai) => !nilai)} aria-pressed={gelap}>{gelap ? "Tema kertas" : "Tema gelap"}</button>
        {ttsTersedia && <button type="button" className="reader-control-button" onClick={toggleTts} aria-pressed={berbicara}>{berbicara ? "Berhenti" : "Baca keras"}</button>}
      </div>
    </div>
    {heading.length > 0 && <nav className="reader-toc" aria-label="Daftar isi artikel">
      <p className="reader-toc-title">Daftar isi</p>
      <ol>{heading.map((item) => <li key={item.id} className={item.level === 3 ? "reader-toc-child" : ""}><a href={`#${item.id}`}>{item.teks}</a></li>)}</ol>
    </nav>}
    <section ref={artikelRef} className="reader-content">{children}</section>
  </div>;
}
