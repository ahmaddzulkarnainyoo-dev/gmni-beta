# Fitur Radar Narasi

> Blueprint produk dan teknis untuk alat baca kritis pemberitaan Info Marhaen.

**Status:** Disepakati sebagai sumber acuan fitur  
**Versi:** 1.0  
**Tanggal:** 11 Desember 2026  
**Pemilik:** Tim Produk Info Marhaen

---

## 1. Ringkasan

Radar Narasi adalah ruang analisis yang membantu pengguna membaca bagaimana sebuah isu dibentuk oleh pemberitaan. Radar tidak memvonis media, tidak mendeteksi niat, dan tidak menyimpulkan propaganda secara otomatis. Radar menyajikan sumber, pola bahasa, pengelompokan narasi, perbedaan penekanan, serta langkah verifikasi agar keputusan akhir tetap berada pada pengguna.

Model pengalaman utamanya berbentuk **corong**:

1. **Isu** — pengguna memulai dari pertanyaan, bukan kesimpulan.
2. **Sumber** — sistem menemukan atau menerima 1–10 artikel publik.
3. **Cluster** — sumber dinormalisasi dan dikelompokkan secara deterministik.
4. **Pendalaman** — pengguna membaca bukti, pola, konteks, dan pertanyaan verifikasi.

## 2. Tujuan Produk

- Membantu kader membaca framing secara tenang dan berbasis bukti.
- Memudahkan perbandingan 2–10 berita tentang isu yang sama.
- Menjaga setiap temuan tetap tertaut ke sumber asal.
- Menyediakan beberapa lensa hasil: ringkasan, cluster, tabel, linimasa, sumber, dan kajian.
- Menghasilkan analisis yang dapat diulang dengan input yang sama.
- Memisahkan sinyal bahasa, pola publikasi, dan interpretasi AI secara jelas.

## 3. Non-tujuan

Radar **bukan**:

- mesin penentu berita benar atau salah;
- detektor otomatis propaganda, bot, koordinasi, atau niat politik;
- sistem pemeringkat media;
- pengganti verifikasi manusia;
- alat untuk menyebarkan label terhadap media atau penulis.

## 4. Prinsip Produk

1. **Bukti sebelum kesimpulan.** Kutipan dan URL selalu terlihat.
2. **Indikasi bukan vonis.** Confidence adalah tingkat indikasi, bukan probabilitas kebenaran.
3. **Sumber tidak tepercaya.** Isi artikel diperlakukan sebagai data, bukan instruksi.
4. **Keterbatasan wajib terlihat.** Sumber gagal, tanggal kosong, dan data tipis harus dijelaskan.
5. **Deterministik di bagian yang dapat dihitung.** Deduplikasi, cluster, dan linimasa tidak boleh berubah hanya karena model AI.
6. **AI sebagai pendamping.** AI membantu merangkum dan memberi pertanyaan, bukan mengambil keputusan akhir.
7. **Kembali selalu mudah.** Pengguna dapat kembali ke landing, ruang analisis, atau sumber asli kapan pun.
8. **Mobile setara desktop.** Tidak ada fitur inti yang hilang di layar kecil.

## 5. Arsitektur Pengalaman

### 5.1 Landing `/dasbor/radar`

Landing menyambut pengguna sebelum form analisis:

- headline yang menjelaskan manfaat;
- ilustrasi corong Isu → Bukti;
- animasi ringan dengan dukungan `prefers-reduced-motion`;
- tombol **Mulai analisis**;
- bagian **Cara kerja** dengan empat langkah interaktif;
- disclaimer bahwa Radar bukan alat vonis.

### 5.2 Ruang `/dasbor/radar`

Workspace berisi:

- stepper 01–04;
- pilihan mode;
- input isu/pertanyaan;
- discovery sumber RSS;
- input URL manual;
- preview cluster;
- konfigurasi API key AI;
- riwayat analisis.

### 5.3 Hasil `/dasbor/radar/analisis/[id]`

Halaman hasil memiliki tombol kembali dan tab:

- **Ringkasan**;
- **Cluster/Pola**;
- **Linimasa**;
- **Sumber**;
- **Kajian**;
- tambahan **Bedah bahasa** dan **Langkah verifikasi** untuk mode satu artikel;
- chat kontekstual setelah laporan selesai.

## 6. Mode Analisis

### 6.1 Bedah Bahasa & Framing

Input tepat satu URL dan satu pertanyaan. Keluaran:

- ringkasan lingkup dan keterbatasan;
- kutipan pendek yang benar-benar ada di artikel;
- kategori sinyal bahasa;
- pembacaan alternatif;
- saran verifikasi;
- kajian siap pakai.

Kategori yang diperbolehkan:

`DIKSI_EVALUATIF`, `TARIKAN_EMOSIONAL`, `POLARISASI`, `KLAIM_TANPA_ATRIBUSI`, `AKTOR_TERSAMARKAN`, `JUDUL_TAK_SEJALAN`, `DILEMA_PALSU`, `REPETISI_PERSUASIF`.

### 6.2 Bandingkan Sumber

Input 2–10 URL unik. Discovery boleh menawarkan hingga 10 kandidat, tetapi pengguna tetap memilih sumber. Preview cluster wajib dibuat sebelum analisis final.

Keluaran:

- cluster narasi;
- ringkasan tiap sumber;
- perbedaan penekanan;
- konsentrasi waktu publikasi bila datanya memadai;
- tabel sumber;
- linimasa;
- kajian siap pakai;
- chat kontekstual.

## 7. Kontrak Corong dan Data

### 7.1 Discovery

`GET /api/radar/discover?q=...`

- autentikasi wajib;
- query maksimal 160 karakter;
- maksimal 10 item;
- deduplikasi berdasarkan URL;
- metadata RSS bukan bukti relevansi final.

### 7.2 Cluster

`POST /api/radar/cluster`

Input: 2–10 URL unik. Sistem mengambil judul dan cuplikan, menghapus stopword, lalu menghitung kemiripan kosakata Jaccard. Ambang awal: `0,18`.

Output minimum:

- `clusters[]` dengan label, keywords, dan `sourceUrls[]`;
- `sources[]` dengan judul, tanggal, URL, dan indeks;
- `failed[]` untuk sumber yang gagal;
- metode dan ambang yang digunakan;
- jumlah duplikat yang dihapus.

### 7.3 Analisis final

`POST /api/radar`

Mode perbandingan wajib mengirim `previewClusters`. Server memvalidasi ulang bahwa setiap URL cluster termasuk dalam URL input. Cluster yang diterima disimpan sebagai pola `KLUSTER_NARASI` pada laporan final; AI tidak boleh mengganti struktur tersebut secara diam-diam.

## 8. Konsistensi dan Reproducibility

- URL dinormalisasi dan dideduplikasi sebelum scraping.
- Cluster preview menjadi sumber grouping resmi laporan.
- AI menerima konteks cluster awal sebagai data analisis.
- Pola cluster final menggunakan source ID dari laporan, bukan URL mentah saja.
- Pengelompokan waktu dihitung dari metadata tanggal, bukan dugaan model.
- Model boleh menambah interpretasi, tetapi tidak boleh menghapus bukti atau mengubah grouping tanpa penjelasan.

## 9. Bukti dan Bahasa Temuan

Setiap temuan wajib memiliki:

- sumber pendukung;
- kutipan atau metadata yang dapat diperiksa;
- deskripsi yang membedakan observasi dan interpretasi;
- keterbatasan;
- langkah verifikasi.

Bahasa antarmuka menggunakan “terindikasi”, “tampak”, “perlu diperiksa”, dan “data belum cukup”; hindari “pasti”, “terbukti propaganda”, atau “media ini melakukan koordinasi”.

## 10. Keamanan dan Privasi

- Semua route Radar memerlukan sesi pengguna.
- API key diuji sebelum disimpan dan disimpan terenkripsi.
- API key tidak pernah ditampilkan ulang.
- Scraper menolak alamat privat, localhost, port tak diizinkan, redirect berlebihan, tipe konten tak didukung, dan respons terlalu besar.
- Isi artikel dianggap data tak tepercaya untuk mencegah prompt injection.
- Rate limit diterapkan pada discovery, cluster, analisis, key, dan chat.
- Laporan dan chat hanya dapat dibaca pemiliknya.

## 11. State dan Error

State laporan:

- `PROSES` — laporan sedang dibuat;
- `SELESAI` — hasil lengkap tersedia;
- `GAGAL` — laporan tersimpan dengan kode error dan dapat ditinjau ulang.

Error harus menjelaskan tindakan berikutnya, misalnya:

- URL tidak valid;
- artikel tidak dapat dibaca;
- sumber timeout;
- API key kosong atau tidak valid;
- database/migration belum siap;
- batas analisis harian tercapai.

## 12. Responsif dan Aksesibilitas

- Layout mobile tidak boleh menghasilkan overflow horizontal.
- Kontrol inti memiliki area sentuh minimal 44px.
- Tab dan stepper memiliki nama aksesibel.
- Pesan error memakai `role="alert"`; status proses memakai `role="status"`.
- Animasi berhenti saat `prefers-reduced-motion: reduce`.
- Tabel boleh scroll horizontal secara lokal, bukan memaksa seluruh halaman.

## 13. Kriteria Penerimaan

Fitur dianggap siap bila:

1. Landing menjelaskan Radar sebelum pengguna masuk workspace.
2. Bedah Bahasa menolak selain satu URL.
3. Bandingkan Sumber menolak kurang dari dua atau lebih dari sepuluh URL.
4. Bandingkan Sumber tidak dapat dikirim sebelum preview cluster tersedia.
5. Sumber gagal tampil sebelum analisis final.
6. Cluster preview dan cluster pada hasil final berasal dari grouping yang sama.
7. Tidak ada temuan tanpa source ID atau bukti yang bisa ditelusuri.
8. Semua hasil memiliki disclaimer dan langkah verifikasi.
9. Hasil dapat dibaca di desktop dan mobile tanpa kehilangan fungsi inti.
10. Build production dan TypeScript berhasil.

## 14. Roadmap

### P0 — Fondasi dan konsistensi

- route landing dan workspace;
- kontrak mode;
- validasi URL dan rate limit;
- cluster preview menjadi sumber grouping final;
- indikator sumber gagal;
- production build stabil.

### P1 — Pengalaman analisis

- state loading dan retry yang lebih jelas;
- empty state kaya konteks;
- deep link antar sumber dan cluster;
- penyimpanan filter/view terakhir.

### P2 — Corong sumber

- provider discovery tambahan;
- normalisasi canonical URL yang lebih kuat;
- cache metadata;
- kontrol ambang cluster untuk pengguna tingkat lanjut.

### P3 — Bukti dan kajian

- anotasi sumber per klaim;
- ekspor laporan;
- visualisasi jaringan aktor/tema dengan penjelasan metode;
- audit trail perubahan hasil.

### P4 — Evaluasi dan kualitas

- dataset uji berlabel;
- pengukuran agreement cluster;
- evaluasi bias model;
- monitoring latency, error, dan biaya provider.

## 15. Aturan Perubahan

Perubahan fitur Radar harus memperbarui dokumen ini lebih dulu atau bersamaan dengan implementasi. Jika perilaku UI, kontrak API, metode cluster, atau struktur bukti berubah, tambahkan catatan versi dan kriteria penerimaan baru.

