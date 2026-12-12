# Plan Perubahan Pengalaman Baca info Marhaen

## Status pelaksanaan — 12 Desember 2026

- **Fase 0:** keputusan dan cakupan tercatat; baseline lintas perangkat dan sesi pembaca belum dilakukan.
- **Fase 1–4:** perubahan fondasi baca, tema, aksi artikel, dan loading/motion sudah diterapkan di kode.
- **Fase 5:** perbaikan statis aksesibilitas dan konsistensi tema sudah diterapkan; validasi manual lintas viewport, keyboard, teknologi bantu, serta sesi pembaca tetap menjadi langkah berikutnya.
- Diagnostik editor pada file yang disentuh tidak menemukan error. Build dan test suite belum dijalankan.

## Sasaran

Meningkatkan halaman artikel agar nyaman untuk sesi baca singkat maupun panjang, mudah dipakai di ponsel dan desktop, konsisten untuk pembaca dengan kebutuhan aksesibilitas beragam, serta tetap terasa sebagai media editorial GMNI. Perubahan mencakup presentasi artikel, kontrol baca, aksi apresiasi/berbagi, loading, dan validasi.

Rencana ini menurunkan audit di [rencana-pengalaman-baca-artikel.md](./rencana-pengalaman-baca-artikel.md) menjadi urutan implementasi. Tidak termasuk redesign beranda, perubahan sistem editorial/CMS besar, atau penggantian identitas merek.

## Prinsip keputusan

- Isi dan konteks editorial mendapat prioritas visual di atas toolbar, angka engagement, serta dekorasi.
- Setiap aksi punya satu pintu masuk yang konsisten; opsi tambahan baru muncul setelah aksi dipilih.
- Pengaturan baca melengkapi zoom/preferensi sistem, bukan menggantikannya.
- Preferensi tema/teks jelas, dapat dipulihkan, dan tidak menyebabkan layout bergeser besar.
- Motion singkat, fungsional, tidak menahan render/interaksi, dan menghormati `prefers-reduced-motion`.
- Utamakan perbaikan yang mempertahankan API/data yang ada; perubahan backend hanya jika desain final memang memerlukannya.

## Fase 0 — Baseline dan keputusan desain

**Tujuan:** memastikan kondisi awal, ruang lingkup, dan definisi keberhasilan jelas sebelum mengubah implementasi.

**Langkah:**

1. Simpan baseline halaman artikel untuk desktop, ponsel, artikel panjang/pendek, artikel dengan/tanpa gambar.
2. Petakan alur tombol apresiasi, bookmark, berbagi, dialog kartu, pengaturan tema/teks, audio, komentar, serta progres baca.
3. Tetapkan sistem visual reader: token tema terang/krem/gelap; ukuran teks; lebar kolom; spacing; style toolbar; state focus/hover/pressed.
4. Putuskan wording apresiasi final dan bentuk ikon tanpa emoji. Usulan awal: **Apresiasi** sebagai satu aksi toggle, bukan rangkaian tepuk berulang. Jaga kompatibilitas penyimpanan/count lama sampai skema migrasi disetujui.
5. Sepakati urutan opsi share: native share bila tersedia; fallback salin tautan, WhatsApp, lalu buat/unduh kartu.

**Area utama:**

- [app/(publik)/artikel/[slug]/page.tsx](./app/(publik)/artikel/[slug]/page.tsx)
- [components/publik/TombolApresiasi.tsx](./components/publik/TombolApresiasi.tsx)
- [components/publik/TombolBagikan.tsx](./components/publik/TombolBagikan.tsx)
- [components/publik/PengalamanBacaArtikel.tsx](./components/publik/PengalamanBacaArtikel.tsx)
- [app/globals.css](./app/globals.css)

**Kriteria keluar:** keputusan istilah, interaksi, state tema dan batas perubahan tercatat; baseline dan skenario uji tersedia.

## Fase 1 — Fondasi keterbacaan dan struktur artikel (prioritas tertinggi)

**Tujuan:** memperbaiki kenyamanan baca tanpa menambah kompleksitas fitur.

**Langkah:**

1. Rapikan ukuran/line-height teks, measure kolom, jarak paragraf, heading, list, blockquote, tabel, tautan dan caption.
2. Pastikan skala judul/dek/byline/tanggal/durasi baca memiliki hierarki, termasuk saat judul panjang atau metadata tidak lengkap.
3. Perbaiki urutan artikel: konteks kategori → judul/dek → penulis/tanggal/durasi → gambar/caption bila ada → aksi → isi → penutup.
4. Pastikan heading konten semantik dan navigasi daftar isi hanya muncul bila panjang/struktur artikel membuatnya berguna.
5. Tangani media dan konten tanpa gambar tanpa slot kosong; pastikan alt/caption/kredit punya aturan yang jelas.
6. Uji zoom browser, reflow, dan layout pada lebar kecil sebelum menyentuh animasi.

**Area utama:**

- [app/(publik)/artikel/[slug]/page.tsx](./app/(publik)/artikel/[slug]/page.tsx)
- [components/publik/PengalamanBacaArtikel.tsx](./components/publik/PengalamanBacaArtikel.tsx)
- [app/globals.css](./app/globals.css)

**Kriteria selesai:** tidak ada scroll horizontal pada alur baca umum; teks dan kontrol tetap utuh saat zoom; hierarki dapat dipahami dengan pemindaian visual dan struktur heading.

## Fase 2 — Preferensi tampilan baca dan tema

**Tujuan:** pembaca dapat menyesuaikan pengalaman baca dengan mudah dan hasilnya konsisten.

**Langkah:**

1. Ubah disclosure menjadi kontrol **Tampilan baca** dengan ringkasan state aktif.
2. Kelompokkan opsi menjadi Tema (Terang/Krem/Gelap), Teks (ukuran/font), dan Jarak (normal/lega); letakkan reset secara sekunder tetapi mudah ditemukan.
3. Refactor warna reader ke token per tema agar shell, progress, toolbar, kontrol, audio player, kutipan, tabel, link dan focus state berubah bersama.
4. Pertahankan penyimpanan lokal dan default/hydration stabil; migrasikan preferensi lama dengan fallback aman.
5. Pastikan pengguna dapat mengubah ukuran via kontrol situs dan tetap memakai zoom browser hingga 200%+ tanpa kehilangan konten.
6. Terapkan transisi warna/ukuran yang cepat, tidak membuat konten bergetar/bergeser dan dapat dikurangi.

**Area utama:**

- [components/publik/PengalamanBacaArtikel.tsx](./components/publik/PengalamanBacaArtikel.tsx)
- [app/globals.css](./app/globals.css)

**Kriteria selesai:** semua state tema konsisten; pilihan aktif terlihat; reset bekerja; preferensi bertahan setelah navigasi/muat ulang; kontras teks, kontrol, link dan fokus lolos pemeriksaan.

## Fase 3 — Sederhanakan aksi apresiasi, bookmark, dan share

**Tujuan:** toolbar artikel lebih tenang dan aksi mudah dipahami.

**Langkah:**

1. Ganti label/emoji tepuk tangan dengan ikon dari sistem ikon portal dan label apresiasi yang disepakati.
2. Rancang interaksi apresiasi sebagai aksi yang tidak terasa seperti spam klik; jelaskan state aktif dan feedback sukses/gagal dengan teks aksesibel.
3. Pertahankan bookmark sebagai aksi terpisah karena tujuannya berbeda (menyimpan untuk nanti).
4. Satukan seluruh opsi berbagi di satu tombol **Bagikan**. Gunakan native share jika didukung; jika tidak, buka menu/dialog fallback.
5. Di dalam alur share, prioritaskan salin link, WhatsApp dan tautan lain; kartu artikel menjadi opsi lanjutan. Hindari duplikasi tombol “Bagikan”.
6. Pastikan dialog/menu bisa dipakai dengan keyboard, Escape, fokus terkelola dan feedback status diumumkan.

**Area utama:**

- [components/publik/TombolApresiasi.tsx](./components/publik/TombolApresiasi.tsx)
- [components/publik/TombolBagikan.tsx](./components/publik/TombolBagikan.tsx)
- [components/publik/ArticleShareDialog.tsx](./components/publik/ArticleShareDialog.tsx)
- [app/(publik)/artikel/[slug]/page.tsx](./app/(publik)/artikel/[slug]/page.tsx)
- API apresiasi yang dipakai tombol saat ini, bila perilaku model apresiasi berubah

**Kriteria selesai:** hanya ada satu entry point share; hasil aksi dapat dipahami; tidak ada regresi pada bookmark, kartu share, autentikasi, atau count yang telah tersimpan.

## Fase 4 — Loading, render, dan motion

**Tujuan:** membuat perpindahan ke artikel terasa mulus tanpa memperlambat baca.

**Langkah:**

1. Selaraskan skeleton dengan layout artikel nyata dan variasi gambar ada/tidak ada.
2. Reserve ruang gambar/metadata untuk menghindari layout shift.
3. Gunakan shimmer/pulse rendah kontras, tidak berkedip dan tidak terus-menerus secara berlebihan.
4. Terapkan transisi masuk konten singkat hanya bila tidak menunda tampilan teks; hindari reveal per kata/paragraf.
5. Hormati `prefers-reduced-motion`; reduced-motion menghapus gerak non-esensial, bukan informasi/status.
6. Audit progress, toolbar/audio sticky, dialog share dan feedback tombol pada layar kecil agar tidak menutupi teks/fokus.

**Area utama:**

- [app/(publik)/artikel/[slug]/loading.tsx](./app/(publik)/artikel/[slug]/loading.tsx)
- [app/globals.css](./app/globals.css)
- [components/publik/PengalamanBacaArtikel.tsx](./components/publik/PengalamanBacaArtikel.tsx)

**Kriteria selesai:** skeleton tidak menyerupai konten yang hilang, layout tidak melompat secara mencolok, teks muncul tanpa animasi yang menghambat, dan reduced-motion memberikan pengalaman tenang.

## Fase 5 — Aksesibilitas, editorial, dan validasi lapangan

**Tujuan:** memastikan kenyamanan tidak hanya dinilai dari tampilan default desktop.

**Matriks validasi:**

- viewport 320–390 px, tablet, desktop, landscape, zoom 200–400%;
- artikel singkat/panjang, judul panjang, tanpa gambar, gambar lambat/gagal, heading/list/tabel/blockquote;
- tema terang/krem/gelap; ukuran teks dan jenis font berbeda;
- navigasi keyboard saja, screen reader, reduced motion, high contrast;
- audio mulai/jeda/lanjut/berhenti, bookmark, apresiasi, share native dan fallback;
- jaringan lambat dan perangkat dengan performa rendah.

**Langkah:**

1. Jalankan pemeriksaan otomatis dan manual terhadap WCAG 2.2 AA; cek terutama kontras, fokus, reflow, target interaksi, label dan dialog.
2. Uji tugas tanpa memberi petunjuk kepada pembaca: menemukan kontrol tema, mengubah ukuran, menyimpan, mengapresiasi, dan membagikan artikel.
3. Libatkan pembaca dengan variasi perangkat/kebiasaan; untuk screen reader atau kebutuhan aksesibilitas, libatkan pengguna yang benar-benar memakai teknologi tersebut.
4. Periksa data/aturan editorial yang mempengaruhi pengalaman: tanggal publikasi/pembaruan, byline, sumber, kredit dan alt text.
5. Catat temuan, perbaiki blocker, baru lakukan polish visual akhir.

**Kriteria selesai:** semua task utama bisa diselesaikan dengan pointer dan keyboard; tidak ada blocker aksesibilitas pada alur utama; tidak ada regresi fungsional; keputusan desain didukung observasi, bukan metrik engagement saja.

## Urutan rilis yang disarankan

1. Fase 0 — baseline dan keputusan.
2. Fase 1 — keterbacaan dan struktur.
3. Fase 2 — tema dan preferensi.
4. Fase 3 — aksi artikel dan share.
5. Fase 4 — loading dan motion.
6. Fase 5 — validasi lintas kebutuhan dan perbaikan akhir.

Fase 1–3 sebaiknya menjadi satu rangkaian review UI agar hirarki artikel, reader controls dan action bar konsisten. Motion dikerjakan setelah layout stabil; polishing tidak mendahului keterbacaan maupun aksesibilitas.

## Batas dan risiko yang perlu dikendalikan

- **Model apresiasi:** istilah baru dapat memerlukan perubahan di API/data atau dashboard; jangan menghapus data lama tanpa keputusan migrasi.
- **Preferensi tersimpan:** perubahan bentuk preference harus backward-compatible agar pilihan pembaca lama tidak reset tanpa alasan.
- **Tema gelap:** perubahan selector/token dapat mempengaruhi player audio dan kontrol sticky pada mobile; cakupan mode harus disepakati sebagai tema reader, bukan tema global situs.
- **Gerak dan performa:** lebih banyak animasi bukan berarti lebih mewah; ukur layout shift, beban perangkat dan kenyamanan.
- **Konten editorial:** tipografi/komponen tidak dapat memperbaiki sumber, struktur naskah atau metadata yang tidak lengkap; sediakan pedoman redaksi terpisah.

## Ukuran keberhasilan

- Pembaca dapat memulai dan melanjutkan membaca tanpa gangguan visual atau layout shift yang mencolok.
- Kontrol inti mudah ditemukan dan berhasil digunakan tanpa bantuan.
- Kenyamanan yang dilaporkan membaik pada mobile, artikel panjang, zoom tinggi, dan mode tema alternatif.
- Tidak ada penurunan task completion atau error pada share, bookmark, apresiasi dan audio.
- Kepatuhan aksesibilitas meningkat berdasarkan kombinasi audit otomatis, pemeriksaan manual, dan sesi pengguna.
- Durasi sesi, views, atau reaksi hanya menjadi data konteks; bukan bukti tunggal kualitas pengalaman.
