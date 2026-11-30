import { fmtTanggal } from "@/lib/articles";

type KomaCardProps = {
  komentar: {
    id: string;
    isi: string;
    tanggal: Date;
    status: "TAMPIL" | "DISEMBUNYIKAN";
    jumlahLaporan: number;
    penulis: { id: string; namaLengkap: string; username?: string } | null;
    artikel: { id: string; judul: string; slug: string };
  };
  onStatusChange?: (id: string, status: "TAMPIL" | "DISEMBUNYIKAN") => void;
};

export function KomaCard({ komentar, onStatusChange }: KomaCardProps) {
  const isTampil = komentar.status === "TAMPIL";
  const canModerate = true; // admin always can

  const Sembunyikan = async () => {
    if (!onStatusChange) return;
    await onStatusChange(komentar.id, "DISEMBUNYIKAN");
  };

  const Tampilkan = async () => {
    if (!onStatusChange) return;
    await onStatusChange(komentar.id, "TAMPIL");
  };

  return (
    <div className="border rounded p-4 border-hitam-200 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded bg-kertas-100 flex items-center justify-center flex-shrink-0">
          {komentar.penulis?.namaLengkap ? komentar.penulis.namaLengkap.split(" ")[0][0] : "?"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs uppercase tracking-wider text-hitam-400">
              {komentar.penulis?.username || komentar.penulis?.namaLengkap || "Tamu"}
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-hitam-300">
              {fmtTanggal(komentar.tanggal)}
            </span>
          </div>

          <p className="font-mono text-base line-clamp-4 whitespace-pre-wrap">
            {komentar.isi}
          </p>

          {canModerate && (
            <div className="mt-3 flex gap-2">
              <button
                onClick={Sembunyikan}
                disabled={!isTampil}
                className="py-1 rounded text-xs font-mono text-gmnimerah-600 border border-gmnimerah-300 hover:bg-gmnimerah-50 transition-colors"
                title="Sembunyikan komentar"
              >
                {isTampil ? "Sembunyikan" : "Sudah disembunyikan"}
              </button>
              {(!isTampil || undefined) && (
                <button
                  onClick={Tampilkan}
                  disabled={isTampil}
                  className="py-1 rounded text-xs font-mono text-hitam-700 border border-hitam-300 hover:bg-hitam-50 transition-colors"
                  title="Tampilkan kembali komentar"
                >
                  {isTampil ? "Sudah tampil" : "Tampilkan"}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-hitam-400">
            {komentar.jumlahLaporan} {komentar.jumlahLaporan === 1 ? "lapor" : "laporan"}
          </span>
        </div>
        {isTampil && (
          <span className="font-mono text-xs uppercase tracking-widest text-hitam-500">
            TAMPIL
          </span>
        )}
        {!isTampil && (
          <span className="font-mono text-xs uppercase tracking-widest text-gmnimerah-600">
            DISEMBUNYIKAN
          </span>
        )}
      </div>
    </div>
  );
}
