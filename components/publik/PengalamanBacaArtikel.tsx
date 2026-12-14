"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

type Heading = { id: string; teks: string; level: 2 | 3 };
type Ukuran = "kecil" | "normal" | "besar";
type Font = "serif" | "sans";
type JarakBaris = "normal" | "longgar";
type TemaBaca = "terang" | "krem" | "gelap";
type StatusBaca = "idle" | "speaking" | "paused";

type PreferensiBaca = {
  ukuran: Ukuran;
  font: Font;
  jarakBaris: JarakBaris;
  tema: TemaBaca;
  kecepatan: number;
};

const KUNCI_PREFERENSI = "gmni-preferensi-baca-v1";
const UKURAN_BAGIAN_UCAPAN = 520;
const PREFERENSI_AWAL: PreferensiBaca = {
  ukuran: "normal",
  font: "serif",
  jarakBaris: "normal",
  tema: "terang",
  kecepatan: 1,
};

function slugHeading(teks: string, indeks: number): string {
  const slug = teks.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
  return `bagian-${slug || indeks + 1}`;
}

function pecahTeks(teks: string, batasKarakter = 1800): string[] {
  const kata = teks.match(/\S+/g) ?? [];
  const bagian: string[] = [];
  let saatIni = "";

  for (const item of kata) {
    if (saatIni && saatIni.length + item.length + 1 > batasKarakter) {
      bagian.push(saatIni);
      saatIni = item;
    } else {
      saatIni = saatIni ? `${saatIni} ${item}` : item;
    }
  }

  if (saatIni) bagian.push(saatIni);
  return bagian;
}

function bacaPreferensi(value: string | null): PreferensiBaca {
  if (!value) return PREFERENSI_AWAL;

  try {
    const data = JSON.parse(value) as Partial<PreferensiBaca> & { gelap?: boolean };
    return {
      ukuran: data.ukuran === "kecil" || data.ukuran === "besar" ? data.ukuran : "normal",
      font: data.font === "sans" ? "sans" : "serif",
      jarakBaris: data.jarakBaris === "longgar" ? "longgar" : "normal",
      tema:
        data.tema === "krem" || data.tema === "gelap"
          ? data.tema
          : data.tema === "terang" || data.gelap !== true
            ? "terang"
            : "gelap",
      kecepatan:
        typeof data.kecepatan === "number" && [0.8, 1, 1.2, 1.4].includes(data.kecepatan)
          ? data.kecepatan
          : 1,
    };
  } catch {
    return PREFERENSI_AWAL;
  }
}

export function PengalamanBacaArtikel({
  children,
  judul,
  headerContent,
  actionsContent,
}: {
  children: ReactNode;
  judul?: string;
  headerContent?: ReactNode;
  actionsContent?: ReactNode;
}) {
  const artikelRef = useRef<HTMLElement>(null);
  const bagianUcapanRef = useRef<string[]>([]);
  const indeksUcapanRef = useRef(0);
  const sesiUcapanRef = useRef(0);
  const posisiUcapanRef = useRef(0);
  const temaTimerRef = useRef<number | null>(null);
  const [progres, setProgres] = useState(0);
  const [heading, setHeading] = useState<Heading[]>([]);
  const [preferensi, setPreferensi] = useState(PREFERENSI_AWAL);
  const [preferensiSiap, setPreferensiSiap] = useState(false);
  const [suaraTersedia, setSuaraTersedia] = useState(false);
  const [suara, setSuara] = useState<SpeechSynthesisVoice[]>([]);
  const [suaraTerpilih, setSuaraTerpilih] = useState("");
  const [statusBaca, setStatusBaca] = useState<StatusBaca>("idle");
  const [pesanBaca, setPesanBaca] = useState("");
  const [opsiSuaraTerbuka, setOpsiSuaraTerbuka] = useState(false);
  const [temaBertransisi, setTemaBertransisi] = useState(false);

  useEffect(() => () => {
    if (temaTimerRef.current !== null) window.clearTimeout(temaTimerRef.current);
  }, []);

  useEffect(() => {
    try {
      // Read after hydration so server and first-client markup use the same defaults.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPreferensi(bacaPreferensi(window.localStorage.getItem(KUNCI_PREFERENSI)));
    } catch (error) {
      console.warn("Preferensi baca tidak dapat dimuat dari penyimpanan lokal.", error);
    }
    setPreferensiSiap(true);
  }, []);

  useEffect(() => {
    if (!preferensiSiap) return;
    try {
      window.localStorage.setItem(KUNCI_PREFERENSI, JSON.stringify(preferensi));
    } catch (error) {
      console.warn("Preferensi baca tidak dapat disimpan di penyimpanan lokal.", error);
    }
  }, [preferensi, preferensiSiap]);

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
      hasil.push({
        id,
        teks,
        level: node.tagName === "H3" ? 3 : 2,
      });
    });
    setHeading(hasil);
  }, []);

  useEffect(() => {
    let frame = 0;
    const elemen = artikelRef.current;
    const hitung = () => {
      const elemen = artikelRef.current;
      if (elemen) {
        const batas = elemen.getBoundingClientRect();
        const awal = window.scrollY + batas.top;
        const tinggi = Math.max(elemen.offsetHeight, 1);
        const ruangGulir = tinggi - window.innerHeight;
        const dibaca = ruangGulir > 0
          ? window.scrollY - awal
          : window.scrollY + window.innerHeight - awal;
        const rentang = ruangGulir > 0 ? ruangGulir : tinggi;
        setProgres(Math.min(100, Math.max(0, (dibaca / rentang) * 100)));
      }
      frame = 0;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(hitung);
    };
    hitung();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const pengamatUkuran = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll);
    if (elemen) pengamatUkuran?.observe(elemen);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      pengamatUkuran?.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) return;

    const sintesis = window.speechSynthesis;
    const perbaruiSuara = () => {
      const daftar = sintesis.getVoices();
      setSuara(daftar);
      setSuaraTersedia(true);
      setSuaraTerpilih((pilihan) => {
        if (pilihan && daftar.some((item) => item.voiceURI === pilihan)) return pilihan;
        return daftar.find((item) => item.lang.toLowerCase().startsWith("id"))?.voiceURI ?? "";
      });
    };

    perbaruiSuara();
    sintesis.addEventListener("voiceschanged", perbaruiSuara);
    return () => {
      sintesis.removeEventListener("voiceschanged", perbaruiSuara);
      sesiUcapanRef.current += 1;
      sintesis.cancel();
    };
  }, []);

  const kelas = useMemo(
    () =>
      [
        "reader-shell",
        statusBaca !== "idle" ? "reader-audio-active" : "",
        opsiSuaraTerbuka ? "reader-audio-options-open" : "",
        `reader-size-${preferensi.ukuran}`,
        `reader-font-${preferensi.font}`,
        `reader-leading-${preferensi.jarakBaris}`,
        preferensi.tema === "krem" ? "reader-cream" : "",
        preferensi.tema === "gelap" ? "reader-dark" : "",
      ]
        .filter(Boolean)
        .join(" "),
    [preferensi, statusBaca, opsiSuaraTerbuka],
  );

  function ubahPreferensi<K extends keyof PreferensiBaca>(kunci: K, nilai: PreferensiBaca[K]) {
    setPreferensi((saatIni) => ({ ...saatIni, [kunci]: nilai }));
  }

  function ubahTema(tema: TemaBaca) {
    if (preferensi.tema === tema) return;
    ubahPreferensi("tema", tema);
    setTemaBertransisi(true);
    if (temaTimerRef.current !== null) window.clearTimeout(temaTimerRef.current);
    temaTimerRef.current = window.setTimeout(() => setTemaBertransisi(false), 720);
  }

  function ubahOpsiSuara(ubah: () => void) {
    ubah();
    if (statusBaca !== "speaking") return;

    const posisi = posisiUcapanRef.current;
    const sesi = ++sesiUcapanRef.current;
    window.speechSynthesis.cancel();
    window.setTimeout(() => mulaiBagianUcapan(sesi, posisi), 40);
  }

  function berhentiBaca() {
    sesiUcapanRef.current += 1;
    window.speechSynthesis.cancel();
    bagianUcapanRef.current = [];
    indeksUcapanRef.current = 0;
    posisiUcapanRef.current = 0;
    setStatusBaca("idle");
    setPesanBaca("");
  }

  function mulaiBagianUcapan(sesi: number, mulaiDari = 0) {
    if (sesi !== sesiUcapanRef.current) return;
    const teks = bagianUcapanRef.current[indeksUcapanRef.current];
    if (!teks) {
      setStatusBaca("idle");
      setPesanBaca("Selesai membaca artikel.");
      return;
    }

    const ucapan = new SpeechSynthesisUtterance(teks.slice(mulaiDari));
    ucapan.lang = "id-ID";
    ucapan.rate = preferensi.kecepatan;
    const pilihan =
      suara.find((item) => item.voiceURI === suaraTerpilih) ??
      suara.find((item) => item.lang.toLowerCase().startsWith("id"));
    if (pilihan) ucapan.voice = pilihan;

    ucapan.onboundary = (event) => {
      if (sesi !== sesiUcapanRef.current) return;
      posisiUcapanRef.current = mulaiDari + event.charIndex;
    };

    ucapan.onend = () => {
      if (sesi !== sesiUcapanRef.current) return;
      indeksUcapanRef.current += 1;
      posisiUcapanRef.current = 0;
      mulaiBagianUcapan(sesi);
    };
    ucapan.onerror = (event) => {
      if (sesi !== sesiUcapanRef.current) return;
      setStatusBaca("idle");
      setPesanBaca(
        event.error === "not-allowed"
          ? "Browser memblokir suara. Coba mulai baca keras sekali lagi."
          : "Baca keras terhenti karena suara gagal diputar.",
      );
    };

    try {
      window.speechSynthesis.speak(ucapan);
      setStatusBaca("speaking");
      setPesanBaca("Sedang membacakan artikel.");
    } catch (error) {
      console.error("Baca keras gagal dimulai.", error);
      setStatusBaca("idle");
      setPesanBaca("Baca keras tidak dapat dimulai di perangkat ini.");
    }
  }

  function mulaiBaca() {
    const isiArtikel = artikelRef.current?.querySelector<HTMLElement>(".konten-artikel")?.innerText.trim();
    const teks = [judul?.trim(), isiArtikel].filter(Boolean).join(". ");
    if (!teks) {
      setPesanBaca("Artikel ini belum memiliki teks untuk dibacakan.");
      return;
    }

    window.speechSynthesis.cancel();
    bagianUcapanRef.current = pecahTeks(teks, UKURAN_BAGIAN_UCAPAN);
    indeksUcapanRef.current = 0;
    posisiUcapanRef.current = 0;
    const sesi = ++sesiUcapanRef.current;
    setPesanBaca("");
    mulaiBagianUcapan(sesi);
  }

  function toggleJedaBaca() {
    if (statusBaca === "paused") {
      const sesi = ++sesiUcapanRef.current;
      const posisi = posisiUcapanRef.current;
      // Recreate the current short segment; resume() can stall on mobile speech engines.
      window.speechSynthesis.cancel();
      setPesanBaca("Melanjutkan bacaan.");
      window.setTimeout(() => mulaiBagianUcapan(sesi, posisi), 40);
      return;
    }
    const posisi = posisiUcapanRef.current;
    sesiUcapanRef.current += 1;
    window.speechSynthesis.cancel();
    posisiUcapanRef.current = posisi;
    setStatusBaca("paused");
    setPesanBaca("Bacaan dijeda.");
  }

  return (
    <div className={kelas}>
      {temaBertransisi && (
        <div className="reader-theme-flash" aria-hidden="true">
          <span style={{ backgroundImage: "url('/logo.png')" }} />
        </div>
      )}
      <div className="reader-progress" role="progressbar" aria-label="Progres membaca artikel" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progres)}>
        <span style={{ width: `${progres}%` }} />
        <output className="reader-progress-value" aria-live="off">{Math.round(progres)}% dibaca</output>
      </div>

      {headerContent && <header className="reader-article-header">{headerContent}</header>}
      {actionsContent && <div className="reader-article-actions">{actionsContent}</div>}

      <section className="reader-toolbar" aria-label="Pengaturan membaca">
        <details className="reader-display-options">
          <summary>
            <span>Tampilan baca</span>
            <span className="reader-preference-summary" aria-hidden="true">
              {preferensi.tema === "gelap" ? "Gelap" : preferensi.tema === "krem" ? "Krem" : "Terang"} · {preferensi.font === "serif" ? "Serif" : "Sans"} · {preferensi.ukuran === "kecil" ? "Kecil" : preferensi.ukuran === "besar" ? "Besar" : "Sedang"}
            </span>
          </summary>
          <div className="reader-settings-row" role="group" aria-label="Tampilan artikel">
          <span className="reader-toolbar-label">Ukuran teks</span>
          <div className="reader-control-group" role="group" aria-label="Ukuran teks">
            {(["kecil", "normal", "besar"] as const).map((ukuran) => (
              <button
                key={ukuran}
                type="button"
                onClick={() => ubahPreferensi("ukuran", ukuran)}
                aria-label={`Ukuran teks ${ukuran}`}
                aria-pressed={preferensi.ukuran === ukuran}
              >
                {ukuran === "kecil" ? "A−" : ukuran === "besar" ? "A+" : "A"}
              </button>
            ))}
          </div>
          <div className="reader-control-group" role="group" aria-label="Jenis huruf">
            <button
              type="button"
              onClick={() => ubahPreferensi("font", "serif")}
              aria-pressed={preferensi.font === "serif"}
              className="font-serif"
            >
              Serif
            </button>
            <button
              type="button"
              onClick={() => ubahPreferensi("font", "sans")}
              aria-pressed={preferensi.font === "sans"}
            >
              Sans
            </button>
          </div>
          <label className="reader-select-label">
            Jarak baris
            <select
              value={preferensi.jarakBaris}
              onChange={(event) => ubahPreferensi("jarakBaris", event.target.value as JarakBaris)}
              aria-label="Jarak antarbaris"
            >
              <option value="normal">Normal</option>
              <option value="longgar">Lebih lega</option>
            </select>
          </label>
          <div className="reader-control-group" role="group" aria-label="Tema bacaan">
            {(["terang", "krem", "gelap"] as const).map((tema) => (
              <button key={tema} type="button" onClick={() => ubahTema(tema)} aria-pressed={preferensi.tema === tema}>
                {tema === "terang" ? "Terang" : tema === "krem" ? "Krem" : "Gelap"}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="reader-control-button"
            onClick={() => setPreferensi(PREFERENSI_AWAL)}
            aria-label="Kembalikan pengaturan baca ke awal"
          >
            Atur awal
          </button>
          </div>
        </details>

        <div className="reader-audio-row" role="group" aria-label="Kontrol audio artikel">
          {!suaraTersedia ? (
            <span className="reader-audio-note">Fitur ini belum didukung browser ini. Coba gunakan browser lain.</span>
          ) : statusBaca === "idle" ? (
            <>
              <button type="button" className="reader-control-button reader-audio-start" onClick={mulaiBaca} aria-label="Dengarkan artikel" title="Dengarkan artikel">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                </svg>
                <span>Dengarkan</span>
              </button>
              {pesanBaca && <span className="reader-audio-note" role="status" aria-live="polite">{pesanBaca}</span>}
            </>
          ) : (
            <span className="reader-audio-status-inline" role="status" aria-live="polite">
              {statusBaca === "paused" ? "Bacaan dijeda" : pesanBaca || "Sedang membacakan artikel"}
            </span>
          )}
          {suaraTersedia && !suara.some((item) => item.lang.toLowerCase().startsWith("id")) && (
            <span className="reader-audio-note">Suara Bahasa Indonesia belum tersedia di perangkat ini; hasil bacaan mungkin kurang alami.</span>
          )}
        </div>
      </section>

      {statusBaca !== "idle" && (
        <section className={`reader-audio-player${opsiSuaraTerbuka ? " is-expanded" : ""}`} aria-label="Pemutar audio artikel">
          <div className="reader-audio-player-main">
            <div className="reader-audio-player-label">
              <strong>Dengarkan artikel</strong>
              {judul && <span className="reader-audio-player-title">{judul}</span>}
              <span>{statusBaca === "paused" ? "Bacaan dijeda" : pesanBaca || "Sedang membacakan isi artikel"}</span>
            </div>
            <div className="reader-audio-player-actions">
              <button type="button" className="reader-control-button reader-audio-play" onClick={toggleJedaBaca} aria-label={statusBaca === "paused" ? "Lanjutkan bacaan" : "Jeda bacaan"}>
                {statusBaca === "paused" ? "Lanjutkan" : "Jeda"}
              </button>
              <button type="button" className="reader-control-button" onClick={() => setOpsiSuaraTerbuka((buka) => !buka)} aria-expanded={opsiSuaraTerbuka}>
                {opsiSuaraTerbuka ? "Tutup pengaturan" : "Atur suara"}
              </button>
              <button type="button" className="reader-control-button reader-audio-stop" onClick={berhentiBaca}>Berhenti</button>
            </div>
          </div>
          {opsiSuaraTerbuka && (
            <div className="reader-audio-player-options">
              <label>
                Kecepatan
                <select value={preferensi.kecepatan} onChange={(event) => ubahOpsiSuara(() => ubahPreferensi("kecepatan", Number(event.target.value)))}>
                  <option value={0.8}>Lambat</option><option value={1}>Normal</option><option value={1.2}>Lebih cepat</option><option value={1.4}>Cepat</option>
                </select>
              </label>
              {suara.length > 0 && <label>
                Suara
                <select value={suaraTerpilih} onChange={(event) => ubahOpsiSuara(() => setSuaraTerpilih(event.target.value))}>
                  <option value="">Otomatis (Bahasa Indonesia)</option>
                  {suara.map((item) => <option key={item.voiceURI} value={item.voiceURI}>{item.name} ({item.lang})</option>)}
                </select>
              </label>}
            </div>
          )}
        </section>
      )}

      {heading.length > 0 && (
        <details className="reader-toc">
          <summary>
            <span>Daftar isi</span>
            <span className="reader-toc-count">{heading.length} bagian</span>
          </summary>
          <nav aria-label="Daftar isi artikel">
            <ol>
              {heading.map((item) => (
                <li key={item.id} className={item.level === 3 ? "reader-toc-child" : ""}>
                  <a href={`#${item.id}`}>{item.teks}</a>
                </li>
              ))}
            </ol>
          </nav>
        </details>
      )}

      <section ref={artikelRef} className="reader-content" aria-label="Isi artikel">
        {children}
      </section>
    </div>
  );
}
