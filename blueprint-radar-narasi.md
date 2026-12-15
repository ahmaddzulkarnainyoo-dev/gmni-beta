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

Saat analisis Bandingkan Sumber, minimal dua artikel harus berhasil dibaca; bila kurang, laporan gagal dengan `RADAR_SUMBER_KURANG` dan tidak dikirim ke AI. Kegagalan scraping membedakan akses ditolak/terbatas, halaman hilang, rate limit, redirect berlebih, dan konten terlalu tipis melalui kode `SCRAPE_*` agar pengguna dapat mengganti sumber secara tepat.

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

## 16. Blueprint motion & visual landing (pra-P1, 2026-12-11)

### Temuan audit tampilan saat ini

- Fondasi charcoal hangat, ivory, dan brass/gold sudah cocok untuk nuansa ruang kajian.
- Hero mobile masih menampilkan judul, deskripsi, CTA, dan funnel sekaligus; belum ada urutan perhatian.
- Orbit memberi atmosfer, tetapi belum menjelaskan alur **isu → sumber → cluster → bukti**.
- Node isu masih berupa drift/dekorasi, belum menjadi transformasi data yang bisa dibaca.
- Belum ada reveal berbasis scroll yang memperkenalkan metode secara bertahap.
- Gold perlu dijadikan aksen bermakna (aktif, konektor, CTA), bukan warna semua elemen.

### Arah pengalaman

Landing menjadi sambutan editorial 45–60 detik yang dapat dipahami tanpa menunggu animasi. Motion menjelaskan perubahan skala analisis, bukan dekorasi; setiap animasi memiliki fallback teks dan bisa dilewati.

1. **Enter (0–1,2 detik):** mark Radar menggambar lingkaran tipis, lalu kicker dan judul muncul split-line fade-up; CTA muncul terakhir.
2. **Idle hero:** orbit utama 28–36 detik, orbit sekunder 22–28 detik, satu titik sinyal mengikuti jalur; tidak ada infinite bounce pada teks.
3. **Scroll reveal:** label, judul, dan copy muncul stagger 60–90 ms; progress rail `01–04` menandai tahap terlihat.
4. **Isu → sumber:** seed isu berputar mengelilingi core, lalu memecah menjadi 10 kartu berita dari jalur berbeda.
5. **Sumber → cluster:** kartu mengalir ke orbit lalu mengelompok menjadi 3–5 pulau narasi berlabel dan jumlah sumber.
6. **Cluster → bukti:** satu pulau dipersempit menjadi kutipan, aktor, dan timeline; koneksi digambar bertahap.
7. **CTA transition:** `Mulai analisis` memberi line/ink wipe 350–450 ms lalu membuka workspace tanpa mengunci input.

### Spesifikasi komposisi dan warna

- Base `#11100F`, surface `#191715`, ivory `#F2EBDD`, muted `#C6BBA8`, brass `#C49A55`.
- Aksen sinyal terbatas: teal desaturasi `#7EA9A0` untuk data/netral dan terracotta `#B96E5D` untuk peringatan; gold bukan indikator risiko.
- Kontras teks utama minimal WCAG AA; teks kecil tidak boleh menjadi satu-satunya pembawa makna.
- Desktop: hero dua kolom, funnel 45–52% lebar. Mobile: satu kolom; funnel dipadatkan setelah CTA.
- Gunakan ruang kosong editorial, garis 1 px, dan noise rendah; hindari blur/glass berat.

### Motion tokens

- `easeEditorial`: `cubic-bezier(.22,1,.36,1)` untuk reveal.
- `easeData`: `cubic-bezier(.65,0,.35,1)` untuk aliran node/kartu.
- Reveal 420–700 ms; micro feedback 160–240 ms; wipe maksimal 450 ms.
- Auto-advance demo 5 detik per state; pause saat hover/focus/touch; kontrol `Jeda` selalu tersedia.
- Loop hanya untuk orbit/sinyal dan memakai `transform`/`opacity`, bukan layout.

### Aksesibilitas dan performa

- Hormati `prefers-reduced-motion`: ganti orbit, parallax, rotasi, dan perpindahan sumbu dengan fade/instant state.
- Sediakan kontrol `Putar demo`/`Jeda demo`; animasi otomatis bukan satu-satunya cara membaca metode.
- Semua node visual memiliki teks/aria-label; jangan gunakan warna saja untuk cluster.
- Lazy-load visual berat; target LCP < 2,5 detik pada mobile 4G dan tanpa horizontal overflow pada 320–430 px.
- Uji keyboard, fokus CTA/tahap/pause, dan sentuh tanpa gesture khusus.

### Rencana implementasi sebelum P1

1. **P0.1 — Motion foundation:** token durasi/easing, reduced-motion, `isPaused`, dan `RevealOnScroll` berbasis IntersectionObserver.
2. **P0.2 — Hero choreography:** enter sequence, sinyal orbit, CTA transition, dan fallback static.
3. **P0.3 — Funnel demo:** state machine `issue → sources → clusters → evidence`, interval 5 detik yang dapat dijeda; data demo deterministik.
4. **P0.4 — Responsive polish:** breakpoint mobile/desktop, safe-area bottom nav, headline, dan uji 320/375/768/1280 px.
5. **P0.5 — QA motion:** reduced motion, keyboard, screen reader, FPS/performance, dan screenshot before/after.

### Acceptance criteria motion

- Dalam 1,2 detik pertama pengguna tahu nama fitur, manfaat, dan CTA tanpa menunggu loop.
- Scroll memperlihatkan empat tahap berurutan; tiap tahap punya perubahan visual yang dapat dijelaskan satu kalimat.
- Demo berhenti saat dijeda/fokus dan tidak mengubah data analisis nyata.
- Reduced-motion tetap utuh, tidak berputar/melompat, dan tetap bisa dianalisis.
- Tidak ada overflow horizontal, teks terpotong, atau CTA tertutup bottom navigation di mobile.

## 17. Alur discovery tanpa salin-tempel (P1, 2026-12-11)

Mode default workspace adalah **Bandingkan Sumber**. Pengguna cukup menulis isu/pertanyaan lalu menekan `Tarik 10 berita`; Radar mengambil kandidat metadata publik, otomatis mengisi draf sumber, dan tetap memberi kontrol untuk menghapus, memilih ulang, atau mengedit URL secara manual. URL manual dipertahankan sebagai fallback, bukan syarat awal. Cluster harus dibangun dari sumber yang sedang terpilih agar hasil eksplorasi dan analisis akhir tetap konsisten.

P1 menambahkan filter judul/media pada kandidat, toggle pilih/hapus per sumber, dan retry dengan query yang sama. Filter hanya memengaruhi tampilan kandidat; sumber yang sudah dipilih tetap dapat ditinjau melalui editor URL dan tidak boleh mengubah isi berita secara diam-diam.

## 18. Bukti dan ekspor kajian (P3, 2026-12-11)

Halaman hasil menyediakan salin laporan dan unduh Markdown. Ekspor memuat topik, waktu analisis, ringkasan, pola/catatan bahasa, langkah verifikasi, disclaimer metodologis, serta daftar URL dan status sumber. Ekspor adalah snapshot hasil saat itu; tidak mengklaim validasi fakta otomatis.

## 19. QA dan readiness (P4, 2026-12-11)

Build production dan lint terfokus pada komponen Radar wajib dijalankan sebelum deploy. Smoke test minimum: discovery isu, filter/pilih/hapus sumber, cluster, peta hasil, ekspor Markdown, reduced-motion, keyboard focus, dan viewport 320-1280 px.

## 20. Fase penyelesaian: landing premium dan workspace Radar penuh (rencana final, 2026-12-12)

### Koreksi produk yang disepakati

Saat ini tombol `Mulai analisis` hanya menyembunyikan intro di halaman yang sama. Ini belum memenuhi konsep halaman baru: sidebar, snackbar, navigasi, dan konteks harus berpindah ke workspace Radar yang berdiri sendiri. Route hasil `/dasbor/radar/analisis/[id]` sudah tersedia, tetapi route workspace perlu dipisahkan dari dashboard umum.

### Fase A - Landing premium (P0)

1. Ubah landing menjadi halaman penuh dengan hierarki editorial: hero singkat, ilustrasi funnel yang menjelaskan transformasi data, CTA utama, dan tombol `Pelajari metode`.
2. Tambahkan entrance choreography, scroll reveal, node isu->sumber->cluster->bukti, dan transisi CTA yang tidak mengubah state analisis.
3. Pastikan mobile tidak terasa seperti desktop yang diperkecil: headline ringkas, funnel vertikal, kontrol animasi dekat ibu jari, dan safe-area bottom navigation.
4. Sediakan fallback reduced-motion dan static poster; animasi tidak boleh menjadi satu-satunya pembawa informasi.

**Penerimaan P0:** landing terbaca dalam 3 detik, premium pada 320/375/768/1280 px, CTA jelas, tidak ada overflow, dan animasi dapat dijeda/dimatikan.

### Fase B - Workspace baru (P0)

1. Buat route `/dasbor/radar/ruang` sebagai shell khusus Radar, tanpa sidebar dashboard umum dan tanpa bottom-nav yang tidak relevan.
2. Shell berisi topbar Radar, tombol `Kembali ke beranda`, status proses, snackbar kontekstual, dan panel kerja responsif.
3. Tombol `Mulai analisis` melakukan `router.push('/dasbor/radar/ruang')`; tidak lagi sekadar `setShowIntro(false)`.
4. Workspace dimulai dari input isu; pengguna dapat menarik kandidat berita otomatis, memilih/menghapus sumber, menyusun cluster, lalu menjalankan analisis.
5. State proses disimpan lewat URL/id dan recovery server sehingga refresh tidak menghilangkan pekerjaan.

**Penerimaan P0:** CTA membuka halaman baru secara nyata; tombol kembali bekerja; snackbar hanya muncul di workspace; refresh dan deep-link aman.

### Fase C - Analisis bebas dan transparan (P1)

1. Default isu-first: tulis pertanyaan, pilih jumlah sumber (5/10/20), rentang waktu, bahasa, dan media.
2. Tarik berita otomatis; URL manual hanya fallback. Setiap sumber memiliki status, tanggal, media, dan alasan gagal.
3. Filter, pilih, hapus, retry, dan edit sumber tanpa mengubah artikel diam-diam.
4. Cluster awal dapat diedit; analisis akhir wajib memakai cluster yang sama agar hasil deterministik.

**Penerimaan P1:** pengguna menyelesaikan analisis tanpa menyalin artikel dan setiap keputusan sumber dapat dilacak.

Jika pengambilan URL gagal, pengguna dapat memberi PDF bertesk atau TXT UTF-8 sebagai cadangan. Batas: 3 MB/file, 4 MB total, PDF maksimal 30 halaman dan teks hasil ekstrak 6.500 karakter. PDF scan/foto tanpa lapisan teks tidak didukung (belum ada OCR). File hanya diproses saat URL terkait gagal; URL asli tetap dicatat, nama file ditampilkan di laporan, dan isi unggahan tidak dianggap telah cocok/terverifikasi terhadap URL.

### Fase D - Hasil multi-view (P2)

Tab hasil: `Ringkasan`, `Peta narasi`, `Tabel sumber`, `Bahasa`, `Timeline`, dan `Bukti`. Semua view memakai data laporan yang sama.

### Fase E - Bukti, ekspor, dan QA (P3/P4)

Tambahkan ekspor Markdown/JSON, disclaimer metodologis, audit trail sumber, lalu jalankan lint, build, smoke test, reduced-motion, keyboard, responsive, dan uji error API sebelum deployment.

### Urutan eksekusi

`P0-A landing` -> `P0-B route workspace` -> `P1 discovery bebas` -> `P2 multi-view` -> `P3 ekspor` -> `P4 QA production`.

Tidak ada fase berikutnya yang dianggap selesai sebelum kriteria penerimaan fase sebelumnya terpenuhi.

### Implementasi pipeline yang disetujui (2026-12-15)

- P1: perjelas error scraping, cegah perbandingan dengan kurang dari dua artikel berhasil, dan dukung PDF/TXT sebagai fallback hanya saat URL gagal. File fallback tetap ditandai sebagai konten unggahan yang belum diverifikasi terhadap URL.
- P2: deduplikasi URL setelah menghapus parameter pelacak, lalu deduplikasi isi dengan kemiripan tinggi. Pengelompokan kini membandingkan pasangan artikel dan membentuk komponen terhubung; pratinjau menyertakan kata bersama, skor Jaccard tertinggi, dan catatan bahwa hubungan transitif bukan bukti framing/koordinasi.
- Batas P2: pengelompokan masih berbasis kosakata, dengan ambang Jaccard 0,18 dan cuplikan sampai 3.200 karakter. Sinonim/parafrasa yang tidak berbagi kosakata bisa terpisah; ambang perlu dievaluasi dengan sampel nyata sebelum dinaikkan atau diganti embedding.
- UI yang berubah hanya keterangan metode, alasan cluster, dan jumlah duplikat agar hasil pipeline dapat dipahami; redesign UI tetap ditunda.

### QA gate

Build production dan lint terfokus pada komponen Radar wajib dijalankan sebelum deploy. Lint global masih memiliki error lama di area non-Radar; error tersebut dicatat terpisah dan tidak boleh dianggap sebagai validasi Radar. Smoke test minimum: discovery isu, filter/pilih/hapus sumber, cluster, peta hasil, ekspor Markdown, reduced-motion, keyboard focus, dan viewport 320–1280 px.

