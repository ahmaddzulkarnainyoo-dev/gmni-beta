export const RADAR_ERROR: Record<string, string> = {
  API_KEY_KOSONG: "API key AI belum diatur. Atur key di Pengaturan AI Radar.",
  API_KEY_INVALID: "Penyedia menolak API key. Salin ulang key dari penyedia dan pastikan memilih penyedia yang sama.",
  AI_KEY_INVALID: "Penyedia menolak API key. Salin ulang key dari penyedia dan pastikan memilih penyedia yang sama.",
  AI_MODEL_INVALID: "API key diterima, tetapi nama model tidak ditemukan atau tidak tersedia untuk penyedia ini. Pilih model bawaan yang disarankan, lalu coba lagi.",
  AI_ACCESS_DENIED: "Penyedia menolak akses. Periksa apakah API key masih aktif dan akun penyedia mengizinkan akses ke model tersebut.",
  AI_REQUEST_INVALID: "Penyedia menolak format uji koneksi. Periksa penyedia dan model, atau pilih model bawaan yang disarankan.",
  AI_RATE_LIMIT: "Penyedia AI membatasi permintaan. Tunggu sebentar lalu coba lagi.",
  AI_TIMEOUT: "Penyedia AI tidak merespons tepat waktu. Coba lagi.",
  AI_INVALID_RESPONSE: "Koneksi ke penyedia berjalan, tetapi respons AI tidak sesuai format Radar. Coba lagi atau gunakan model bawaan yang disarankan.",
  AI_EVIDENCE_INVALID: "AI memberi kutipan yang tidak cocok dengan artikel. Coba analisis lagi; temuan tanpa kutipan yang bisa diverifikasi tidak ditampilkan.",
  AI_UNAVAILABLE: "Penyedia AI sedang tidak tersedia. Coba lagi nanti.",
  RADAR_ANALISIS_GAGAL: "Analisis gagal diproses. Periksa sumber atau coba lagi.",
  RADAR_BATAS_HARIAN: "Batas 10 analisis per hari tercapai.",
  RADAR_CHAT_PENUH: "Riwayat chat laporan ini sudah mencapai batas. Hapus laporan atau mulai analisis baru.",
  SCRAPE_TIMEOUT: "Sumber tidak merespons dalam batas waktu.",
  SCRAPE_URL_INVALID: "URL sumber tidak valid atau tidak diizinkan.",
  SCRAPE_TIPE_TIDAK_DIDUKUNG: "Sumber tidak mengembalikan halaman HTML yang didukung.",
  SCRAPE_TANGGAPAN_BESAR: "Halaman sumber melebihi batas ukuran yang diizinkan.",
  SCRAPE_GAGAL: "Sumber gagal diambil. Periksa URL atau coba sumber lain.",
};

export function pesanRadar(errorCode: string | null | undefined): string {
  return RADAR_ERROR[errorCode ?? ""] ?? RADAR_ERROR.RADAR_ANALISIS_GAGAL;
}
