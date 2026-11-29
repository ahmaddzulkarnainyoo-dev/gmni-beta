export const RADAR_ERROR: Record<string, string> = {
  API_KEY_KOSONG: "API key AI belum diatur. Atur key di Pengaturan AI Radar.",
  API_KEY_INVALID: "API key atau model tidak dapat digunakan. Periksa kembali pengaturan penyedia AI.",
  AI_KEY_INVALID: "API key atau model tidak dapat digunakan. Periksa kembali pengaturan penyedia AI.",
  AI_RATE_LIMIT: "Penyedia AI membatasi permintaan. Tunggu sebentar lalu coba lagi.",
  AI_TIMEOUT: "Penyedia AI tidak merespons tepat waktu. Coba lagi.",
  AI_INVALID_RESPONSE: "Respons AI tidak dapat diproses. Coba lagi.",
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