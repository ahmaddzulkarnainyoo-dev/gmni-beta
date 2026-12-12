"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DaftarPercakapan } from "./DaftarPercakapan";
import { JendelaChat } from "./JendelaChat";
import { VerifikasiSafety } from "./VerifikasiSafety";
import {
  ambilSemuaVersiKunci,
  unwrapSemuaVersiKunci,
  cekKunciTersedia,
  generateDanSimpanKunci,
  rotasiKunciPercakapan,
  setBurnerRoom,
  setUserId,
} from "@/lib/e2ee-klien";

type PesanItem = {
  id: string;
  isi: string;
  status: "TERKIRIM" | "DIBACA" | "DIHAPUS";
  tanggal: string;
  pengirimId: string;
  pengirim: { id: string; namaLengkap: string; username: string };
  nonce?: string | null;
  algoritma?: "NONE" | "AES_GCM";
  diubahAt?: string | null;
};

type Lawan = {
  id: string;
  namaLengkap: string;
  username: string;
  fotoProfil: string | null;
  statusAkun: string;
  publikKunciEnkripsi?: string | null;
  modeBurner?: boolean;
  ttlAt?: string | null;
  burnAfterRead?: boolean;
};

export type RoomItem = {
  id: string;
  pesanTerakhirAt: string | null;
  lawan: Lawan | null;
  pesanTerakhir: { isi: string; tanggal: string; pengirimId: string } | null;
  belumDibaca: number;
  diblokir?: boolean;
};

type KaderBaru = {
  id: string;
  namaLengkap: string;
  username: string;
  fotoProfil?: string | null;
};

// Polling ringan ala plan 3.1: chat aktif 5 dtk, daftar 10 dtk, hanya saat
// tab terlihat (hemat kuota serverless) + refresh langsung saat tab kembali
// aktif agar pesan/room baru terlihat segera, bukan menunggu interval.
const INTERVAL_CHAT_MS = 5000;
const INTERVAL_DAFTAR_MS = 10000;
const AWALAN_TEMP = "baru:";

function gabungPesan(lama: PesanItem[], tambahan: PesanItem[]): PesanItem[] {
  const ganti = new Map<string, PesanItem>();
  const baru: PesanItem[] = [];
  for (const p of tambahan) {
    const [idAsli, penanda] = p.id.split("|ganti:");
    if (penanda) ganti.set(penanda, { ...p, id: idAsli });
    else baru.push(p);
  }
  const hasil = lama.map((p) => ganti.get(p.id) ?? p);
  const ada = new Set(hasil.map((p) => p.id));
  for (const p of baru) {
    if (!ada.has(p.id)) {
      hasil.push(p);
      ada.add(p.id);
    }
  }
  return hasil
    .sort((a, b) => +new Date(a.tanggal) - +new Date(b.tanggal))
    .slice(-200);
}

/**
 * Gabungkan daftar room server dengan room sementara "baru:" milik klien.
 * Temp room dipertahankan selama room aslinya belum terlihat dari server,
 * dan dibuang begitu room asli muncul; mapping tempKeAsli dipakai pemanggil
 * untuk memindahkan seleksi aktif ke room asli.
 */
function gabungRoom(
  lama: RoomItem[],
  server: RoomItem[],
): { hasil: RoomItem[]; tempKeAsli: Map<string, string> } {
  const tempKeAsli = new Map<string, string>();
  const sisa: RoomItem[] = [];
  for (const t of lama) {
    if (!t.id.startsWith(AWALAN_TEMP)) continue;
    const asli = server.find((r) => r.lawan?.id === t.id.slice(AWALAN_TEMP.length));
    if (asli) tempKeAsli.set(t.id, asli.id);
    else sisa.push(t);
  }
  return { hasil: [...sisa, ...server], tempKeAsli };
}

/** Orkestrasi ruang obrolan: daftar + chat + polling (opsi A plan 3.1). */
export function RuangObrolan({
  userId,
  awal,
  denganUsername,
}: {
  userId: string;
  awal: RoomItem[];
  denganUsername?: string;
}) {
  const [room, setRoom] = useState<RoomItem[]>(awal);
  const [memuatDaftarAwal, setMemuatDaftarAwal] = useState(awal.length === 0);
  const [aktifId, setAktifId] = useState<string | null>(awal[0]?.id ?? null);
  const [pesan, setPesan] = useState<PesanItem[]>([]);
  const [memuatChat, setMemuatChat] = useState(false);
  const [erorRiwayat, setErorRiwayat] = useState<string | null>(null);
  const [erorDaftar, setErorDaftar] = useState<string | null>(null);
  const [kunciVersiMap, setKunciVersiMap] = useState<Map<number, CryptoKey>>(
    new Map(),
  );
  const [e2eeSiap, setE2eeSiap] = useState(false);
  const [rotasiMemuat, setRotasiMemuat] = useState(false);
  const [bukaPengaturanBurner, setBukaPengaturanBurner] = useState(false);
  const [burnerMenyimpan, setBurnerMenyimpan] = useState(false);
  const [burnerMode, setBurnerMode] = useState(false);
  const [burnerTtl, setBurnerTtl] = useState("");
  const [burnerBurnAfterRead, setBurnerBurnAfterRead] = useState(false);
  const cursorRef = useRef<string | null>(null);
  const aktifRef = useRef<string | null>(null);
  const roomRef = useRef<RoomItem[]>(awal);
  const kunciVersiRef = useRef<Map<number, CryptoKey>>(new Map());

  // Kunci AES terbaru untuk enkripsi pesan baru (E2EE). Diambil dari versi
  // kunci tertinggi di kunciVersiMap, sehingga selalu sinkron setelah rotasi
  // kunci atau pemuatan riwayat versi kunci.
  const kunciAes = useMemo(() => {
    if (kunciVersiMap.size === 0) return null;
    const versiTerbaru = Math.max(...kunciVersiMap.keys());
    return kunciVersiMap.get(versiTerbaru) ?? null;
  }, [kunciVersiMap]);

  // Inisialisasi E2EE: set userId, generate kunci RSA bila belum ada, simpan
  // privat ke IndexedDB dan unggah publik ke server.
  useEffect(() => {
    let aktif = true;
    (async () => {
      setUserId(userId);
      const sudah = await cekKunciTersedia();
      if (!sudah) {
        try {
          await generateDanSimpanKunci();
        } catch {
          /* gagal generate kunci — chat tetap bisa dipakai tanpa E2EE */
        }
      }
      if (aktif) setE2eeSiap(true);
    })();
    return () => {
      aktif = false;
    };
  }, [userId]);

  // Ambil semua versi kunci simetri percakapan saat room aktif berganti
  // (untuk forward secrecy — dekripsi pesan lama dengan kunci versi lama).
  useEffect(() => {
    let aktif = true;
    (async () => {
      if (!aktifId || aktifId.startsWith(AWALAN_TEMP)) {
        setKunciVersiMap(new Map());
        kunciVersiRef.current = new Map();
        return;
      }
      // Ambil semua versi kunci dari server.
      const daftarKunci = await ambilSemuaVersiKunci(aktifId);
      if (!aktif) return;
      const userIdLokal = userId;

      // Unwrap setiap versi dengan kunci privat pengguna.
      const mapBaru = await unwrapSemuaVersiKunci(userIdLokal, daftarKunci);

      if (aktif) {
        setKunciVersiMap(mapBaru);
        kunciVersiRef.current = mapBaru;
      }
    })();
    return () => {
      aktif = false;
    };
  }, [aktifId, userId]);

  // Sinkronisasi ref via effect (bukan saat render) sesuai aturan react-hooks/refs.
  useEffect(() => {
    aktifRef.current = aktifId;
  }, [aktifId]);
  useEffect(() => {
    roomRef.current = room;
  }, [room]);

  const muatRiwayat = useCallback(async (id: string, polling = false) => {
    if (!polling) {
      setMemuatChat(true);
      setErorRiwayat(null);
      cursorRef.current = null;
    }
    try {
      const url =
        polling && cursorRef.current
          ? `/api/pesan/${id}?setelah=${encodeURIComponent(cursorRef.current)}`
          : `/api/pesan/${id}`;
      const res = await fetch(url);
      if (!res.ok) {
        // Jangan telan kegagalan sebagai "Belum ada pesan" - tampilkan banner.
        if (!polling) {
          setPesan([]);
          setErorRiwayat("Riwayat percakapan gagal dimuat. Coba lagi sebentar.");
        }
        return;
      }
      const data = (await res.json()) as { pesan?: PesanItem[] };
      const daftar = data.pesan ?? [];
      if (aktifRef.current !== id) return;
      setPesan((lama) => gabungPesan(polling ? lama : [], daftar));
      const terakhir = [...daftar].pop();
      if (terakhir) cursorRef.current = terakhir.tanggal;
      else if (!polling) setPesan([]);
    } catch {
      if (!polling) {
        setErorRiwayat("Tidak dapat menghubungi server untuk memuat riwayat.");
      }
    } finally {
      if (!polling) setMemuatChat(false);
    }
  }, []);

  const muatDaftar = useCallback(async () => {
    try {
      const res = await fetch("/api/pesan/percakapan");
      if (!res.ok) {
        // Permukaan error: jangan diam-diam tampil kosong (terlihat seperti
        // pesan "tidak sampai"). Polling berikutnya mencoba lagi otomatis.
        setErorDaftar("Koneksi ke layanan pesan bermasalah. Mencoba lagi...");
        return;
      }
      const data = (await res.json()) as { percakapan?: RoomItem[] };
      if (!data.percakapan) {
        setErorDaftar("Balasan server tidak valid. Mencoba lagi...");
        return;
      }
      setErorDaftar(null);
      // Merge, bukan replace penuh: room sementara "baru:" jangan sampai
      // hilang digulung polling 10 detik (penyebab panel kanan kosong).
      const { hasil, tempKeAsli } = gabungRoom(roomRef.current, data.percakapan);
      roomRef.current = hasil;
      setRoom(hasil);
      const aktif = aktifRef.current;
      const idAsli = aktif ? tempKeAsli.get(aktif) : undefined;
      if (idAsli) {
        setAktifId(idAsli);
        void muatRiwayat(idAsli);
      }
    } catch {
      setErorDaftar("Tidak dapat menghubungi server pesan. Mencoba lagi...");
    } finally {
      setMemuatDaftarAwal(false);
    }
  }, [muatRiwayat]);

  // Initial room list is fetched after mount when server props are empty.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch helper updates loading state
    if (awal.length === 0) void muatDaftar();
  }, [awal.length, muatDaftar]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- pola orkestrasi polling: muat riwayat saat room berganti
    if (aktifId && !aktifId.startsWith(AWALAN_TEMP)) void muatRiwayat(aktifId);
    else if (!aktifId) setPesan([]);
  }, [aktifId, muatRiwayat]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden || !aktifRef.current) return;
      if (aktifRef.current.startsWith(AWALAN_TEMP)) return;
      void muatRiwayat(aktifRef.current, true);
    }, INTERVAL_CHAT_MS);
    return () => clearInterval(t);
  }, [muatRiwayat]);

  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      muatDaftar();
    }, INTERVAL_DAFTAR_MS);
    return () => clearInterval(t);
  }, [muatDaftar]);

  // Tab kembali terlihat / window fokus: muat daftar (dan chat aktif) SEKARANG,
  // jangan menunggu interval — room/pesan baru langsung tampil (gejala
  // "pesan tidak sampai" selama tab hidden).
  useEffect(() => {
    const segarkan = () => {
      if (document.hidden) return;
      void muatDaftar();
      const aktif = aktifRef.current;
      if (aktif && !aktif.startsWith(AWALAN_TEMP)) {
        void muatRiwayat(aktif, true);
      }
    };
    document.addEventListener("visibilitychange", segarkan);
    window.addEventListener("focus", segarkan);
    return () => {
      document.removeEventListener("visibilitychange", segarkan);
      window.removeEventListener("focus", segarkan);
    };
  }, [muatDaftar, muatRiwayat]);

  // Fase 3: rotasi kunci (forward secrecy)
  async function handleRotasiKunci() {
    if (!aktifId) return;
    setRotasiMemuat(true);
    try {
      await rotasiKunciPercakapan(aktifId);
      // Muat ulang semua versi kunci setelah rotasi.
      const daftarKunci = await ambilSemuaVersiKunci(aktifId);
      const mapBaru = await unwrapSemuaVersiKunci(userId, daftarKunci);
      setKunciVersiMap(mapBaru);
      kunciVersiRef.current = mapBaru;
    } catch (e) {
      setErorRiwayat(
        e instanceof Error ? e.message : "Gagal memutar kunci.",
      );
    } finally {
      setRotasiMemuat(false);
    }
  }

  // Fase 3: buka/tutup dialog pengaturan burner
  function handleBukaPengaturanBurner() {
    if (!lawanAktif) return;
    setBurnerMode(lawanAktif.modeBurner ?? false);
    const tanggal = lawanAktif.ttlAt ? new Date(lawanAktif.ttlAt) : null;
    const tanggalLokal =
      tanggal && !Number.isNaN(tanggal.getTime())
        ? new Date(tanggal.getTime() - tanggal.getTimezoneOffset() * 60_000)
            .toISOString()
            .slice(0, 16)
        : "";
    setBurnerTtl(tanggalLokal);
    setBurnerBurnAfterRead(lawanAktif.burnAfterRead ?? false);
    setBukaPengaturanBurner(true);
  }

  async function handleSimpanPengaturanBurner() {
    if (!aktifId) return;
    const ttl = burnerTtl ? new Date(burnerTtl).toISOString() : undefined;
    setBurnerMenyimpan(true);
    try {
      await setBurnerRoom(aktifId, {
        modeBurner: burnerMode,
        ttlAt: ttl,
        burnAfterRead: burnerBurnAfterRead,
      });
      await muatDaftar();
      setBukaPengaturanBurner(false);
    } catch (e) {
      setErorRiwayat(
        e instanceof Error ? e.message : "Gagal menyimpan pengaturan burner.",
      );
    } finally {
      setBurnerMenyimpan(false);
    }
  }

  function handleTutupPengaturanBurner() {
    setBukaPengaturanBurner(false);
  }

  function handleTerkirim(p: PesanItem) {
    setPesan((lama) => gabungPesan(lama, [p]));
    if (!p.id.includes("|ganti:") && !p.id.startsWith("optimis-")) {
      cursorRef.current = p.tanggal;
      void muatDaftar();
    }
  }

  // Pilih kader dari pencarian: pakai room asli bila sudah ada (di state
  // maupun di DB), baru buat room sementara bila benar-benar belum obrolan.
  const handleMulaiBaru = useCallback(
    async (kader: KaderBaru) => {
      setErorRiwayat(null);
      const lokal = roomRef.current.find((r) => r.lawan?.id === kader.id);
      if (lokal) {
        setAktifId(lokal.id);
        void muatRiwayat(lokal.id);
        return;
      }
      try {
        const res = await fetch(
          `/api/pesan/percakapan?dengan=${encodeURIComponent(kader.id)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as { percakapanId?: string | null };
          if (data.percakapanId) {
            await muatDaftar();
            const asli = roomRef.current.find((r) => r.lawan?.id === kader.id);
            const idRoom = asli?.id ?? data.percakapanId;
            setAktifId(idRoom);
            void muatRiwayat(idRoom);
            return;
          }
        }
      } catch {
        /* gagal jaringan: lanjut buat room sementara */
      }
      const tempId = `${AWALAN_TEMP}${kader.id}`;
      const temp: RoomItem = {
        id: tempId,
        pesanTerakhirAt: null,
        lawan: {
          id: kader.id,
          namaLengkap: kader.namaLengkap,
          username: kader.username,
          fotoProfil: kader.fotoProfil ?? null,
          statusAkun: "AKTIF",
        },
        pesanTerakhir: null,
        belumDibaca: 0,
      };
      roomRef.current = [temp, ...roomRef.current.filter((r) => r.id !== tempId)];
      setRoom(roomRef.current);
      setAktifId(tempId);
    },
    [muatDaftar, muatRiwayat],
  );

  // Deep-link ?dengan=<username> dari tombol "Kirim Pesan" profil:
  // buka room asli bila ada, atau buat room sementara (jangan diam).
  useEffect(() => {
    if (!denganUsername) return;
    const target = denganUsername.trim().toLowerCase();
    if (!target) return;
    void (async () => {
      const sudah = roomRef.current.find(
        (r) => r.lawan?.username.toLowerCase() === target,
      );
      if (sudah) {
        setAktifId(sudah.id);
        return;
      }
      try {
        const res = await fetch(
          `/api/pesan/percakapan?dengan=${encodeURIComponent(target)}`,
        );
        if (res.ok) {
          const data = (await res.json()) as {
            percakapanId?: string | null;
            lawan?: Lawan | null;
          };
          if (data.percakapanId) {
            await muatDaftar();
            const cocok =
              roomRef.current.find(
                (r) => r.lawan?.username.toLowerCase() === target,
              ) ?? roomRef.current.find((r) => r.id === data.percakapanId);
            if (cocok) {
              setAktifId(cocok.id);
              return;
            }
          }
          if (data.lawan) {
            void handleMulaiBaru({
              id: data.lawan.id,
              namaLengkap: data.lawan.namaLengkap,
              username: data.lawan.username,
              fotoProfil: data.lawan.fotoProfil,
            });
            return;
          }
        }
      } catch {
        /* diam - pengguna masih bisa memakai pencarian manual */
      }
    })();
  }, [denganUsername, handleMulaiBaru, muatDaftar]);

  const lawanAktif = room.find((r) => r.id === aktifId)?.lawan ?? null;
  const diblokirAktif = room.find((r) => r.id === aktifId)?.diblokir ?? false;
  const aktifBaru = aktifId?.startsWith(AWALAN_TEMP) === true;

  return (
    <div className="flex flex-col gap-4 md:flex-row">
      <DaftarPercakapan
        room={room}
        aktifId={aktifId}
        userId={userId}
        onPilih={setAktifId}
        onMulaiBaru={handleMulaiBaru}
        tersembunyiMobile={aktifId !== null}
        eror={erorDaftar}
        memuat={memuatDaftarAwal}
        onCobaLagi={() => void muatDaftar()}
      />
      <div className={`flex-1 ${aktifId === null ? "hidden md:block" : "block"}`}>
        {/* Dialog pengaturan burner (Fase 3) */}
        {bukaPengaturanBurner && lawanAktif && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <div
              aria-hidden
              onClick={handleTutupPengaturanBurner}
              className="absolute inset-0 bg-hitam-900/70"
            />
            <div
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-sm border-2 border-hitam-900 bg-kertas-50 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b-2 border-hitam-900 bg-hitam-900 px-4 py-2.5 text-white">
                <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em]">
                  Pengaturan Burner Room
                </p>
                <button
                  type="button"
                  aria-label="Tutup dialog"
                  onClick={handleTutupPengaturanBurner}
                  className="flex min-h-8 min-w-8 items-center justify-center border border-white/30 font-mono text-sm transition-colors hover:border-gmnimerah-400 hover:text-gmnimerah-400"
                >
                  ✕
                </button>
              </div>
              <div className="px-5 py-5 space-y-4">
                <p className="font-serif text-base font-bold text-hitam-900">
                  Burner Room
                </p>
                <p className="text-sm text-hitam-700">
                  Room akan self-destruct setelah waktu yang ditentukan. Semua
                  jejak pesan akan dihapus dari server.
                </p>
                <label className="flex items-center gap-2 text-sm font-sans text-hitam-900">
                  <input
                    type="checkbox"
                    checked={burnerMode}
                    onChange={(e) => setBurnerMode(e.target.checked)}
                    className="rounded border-hitam-900 text-hitam-900 focus:ring-hitam-900"
                  />
                  Aktifkan mode burner
                </label>
                {burnerMode && (
                  <>
                    <label className="block text-xs font-mono uppercase tracking-widest text-hitam-500">
                      Kedaluwarsa (ttlAt)
                    </label>
                    <input
                      type="datetime-local"
                      value={burnerTtl}
                      onChange={(e) => setBurnerTtl(e.target.value)}
                      className="w-full border-2 border-hitam-900 bg-kertas-100 px-3 py-2 text-sm text-hitam-900 outline-none focus:border-gmnimerah-500"
                    />
                    <label className="flex items-center gap-2 text-sm font-sans text-hitam-900 mt-3">
                      <input
                        type="checkbox"
                        checked={burnerBurnAfterRead}
                        onChange={(e) =>
                          setBurnerBurnAfterRead(e.target.checked)
                        }
                        className="rounded border-hitam-900 text-hitam-900 focus:ring-hitam-900"
                      />
                      Hapus pesan setelah dibaca (burn after read)
                    </label>
                  </>
                )}
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={handleTutupPengaturanBurner}
                    className="min-h-10 border border-hitam-900 px-4 py-2 font-sans text-xs font-bold uppercase tracking-widest text-hitam-900 transition-colors hover:bg-hitam-900 hover:text-white"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleSimpanPengaturanBurner}
                    className="min-h-10 border-2 border-gmnimerah-500 bg-gmnimerah-500 px-4 py-2 font-sans text-xs font-bold uppercase tracking-widest text-white hover:bg-gmnimerah-600 transition-colors"
                  >
                    Simpan
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {aktifBaru ? (
          <MulaiPercakapanBaru
            aktifId={aktifId as string}
            lawan={lawanAktif}
            userId={userId}
            onSiap={(idBaru) => {
              setAktifId(idBaru);
              void muatDaftar();
              void muatRiwayat(idBaru);
            }}
            onKembali={() => setAktifId(null)}
          />
        ) : (
          <div className="flex flex-col h-full">
            {e2eeSiap && lawanAktif && (
              <div className="flex gap-2 p-3 border-b-2 border-hitam-900 bg-kertas-50">
                <button
                  type="button"
                  onClick={() => void handleRotasiKunci()}
                  disabled={rotasiMemuat}
                  className="flex-1 border-2 border-hitam-900 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-hitam-900 hover:bg-hitam-900 hover:text-white transition-colors disabled:opacity-50"
                >
                  {rotasiMemuat ? "Memutar kunci…" : "Putar Kunci (Forward Secrecy)"}
                </button>
                <button
                  type="button"
                  onClick={handleBukaPengaturanBurner}
                  className="flex-1 border-2 border-gmnimerah-500 bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-gmnimerah-600 hover:bg-gmnimerah-500 hover:text-white transition-colors disabled:opacity-50"
                >
                  Pengaturan Burner
                </button>
              </div>
            )}
            <JendelaChat
              percakapanId={aktifId}
              lawan={lawanAktif}
              diblokir={diblokirAktif}
              pesan={pesan}
              userId={userId}
              memuat={memuatChat}
              eror={erorRiwayat}
              onTerkirim={handleTerkirim}
              onKembali={() => setAktifId(null)}
              kunciVersiMap={kunciVersiMap}
              kunciAes={kunciAes}
            />
            {lawanAktif && (
              <VerifikasiSafety
                lawanId={lawanAktif.id}
                lawanNama={lawanAktif.namaLengkap}
                lawanKunciPublikB64={lawanAktif.publikKunciEnkripsi ?? undefined}
              />
            )}
            {bukaPengaturanBurner && (
              <div
                className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget) {
                    handleTutupPengaturanBurner();
                  }
                }}
              >
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="judul-pengaturan-burner"
                  className="w-full max-w-md border-2 border-hitam-900 bg-white p-5 shadow-xl"
                >
                  <h2
                    id="judul-pengaturan-burner"
                    className="font-serif text-xl font-bold text-hitam-900"
                  >
                    Pengaturan pesan sementara
                  </h2>
                  <label className="mt-4 flex items-center gap-3 text-sm text-hitam-700">
                    <input
                      type="checkbox"
                      checked={burnerMode}
                      onChange={(event) => setBurnerMode(event.target.checked)}
                    />
                    Aktifkan mode pesan sementara
                  </label>
                  <label className="mt-4 block text-sm text-hitam-700">
                    Hapus pesan setelah
                    <input
                      type="datetime-local"
                      value={burnerTtl}
                      onChange={(event) => setBurnerTtl(event.target.value)}
                      className="mt-1 block w-full border border-hitam-300 px-3 py-2"
                    />
                    <span className="mt-1 block text-xs text-hitam-500">
                      Kosongkan jika tidak ingin mengubah batas waktu yang sudah disetel.
                    </span>
                  </label>
                  <label className="mt-4 flex items-center gap-3 text-sm text-hitam-700">
                    <input
                      type="checkbox"
                      checked={burnerBurnAfterRead}
                      onChange={(event) =>
                        setBurnerBurnAfterRead(event.target.checked)
                      }
                    />
                    Hapus setelah dibaca
                  </label>
                  <div className="mt-6 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={handleTutupPengaturanBurner}
                      disabled={burnerMenyimpan}
                      className="border border-hitam-300 px-3 py-2 text-sm text-hitam-700 disabled:opacity-50"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSimpanPengaturanBurner()}
                      disabled={burnerMenyimpan}
                      className="bg-gmnimerah-600 px-3 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      {burnerMenyimpan ? "Menyimpan..." : "Simpan"}
                    </button>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MulaiPercakapanBaru({
  aktifId,
  lawan,
  userId,
  onSiap,
  onKembali,
}: {
  aktifId: string;
  lawan: Lawan | null;
  userId: string;
  onSiap: (idBaru: string) => void;
  onKembali: () => void;
}) {
  const [pesanLokal, setPesanLokal] = useState<PesanItem[]>([]);
  const [eror, setEror] = useState<string | null>(null);

  async function kirimPertama(isi: string) {
    const penerimaId = aktifId.replace(AWALAN_TEMP, "");
    setEror(null);
    try {
      const res = await fetch("/api/pesan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ penerimaId, isi }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        percakapanId?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.percakapanId) {
        setEror(data.error ?? "Gagal memulai percakapan.");
        return;
      }
      onSiap(data.percakapanId);
    } catch {
      setEror("Tidak dapat menghubungi server.");
    }
  }

  return (
    <div className="flex min-h-[420px] flex-1 flex-col">
      {eror && (
        <p
          role="alert"
          className="mb-3 border-2 border-gmnimerah-500 bg-gmnimerah-50 px-3 py-2 text-sm font-semibold text-gmnimerah-700"
        >
          {eror}
        </p>
      )}
      <JendelaChat
        percakapanId="baru"
        lawan={lawan}
        pesan={pesanLokal}
        userId={userId}
        memuat={false}
        onTerkirim={(p) => {
          if (!p.id.startsWith("optimis-")) return;
          setPesanLokal((lama) => gabungPesan(lama, [p]));
          void kirimPertama(p.isi);
        }}
        onKembali={onKembali}
      />
    </div>
  );
}

