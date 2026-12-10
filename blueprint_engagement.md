# BLUEPRINT ENGAGEMENT: JARINGAN KADER & RUANG PERGERAKAN

**Status dokumen:** Panduan kerja v1.0  
**Ditujukan untuk:** Agen AI, developer, designer, product owner, admin, dan pengelola komunitas  
**Dokumen induk:** [`blueprint.md`](./blueprint.md)

## 1. Cara menggunakan dokumen ini

Dokumen ini adalah panduan khusus untuk membangun engagement di Info Marhaen. Baca sebelum mengubah atau membuat fitur yang berhubungan dengan profil, postingan, feed, komentar, reaksi, follow, notifikasi, gamifikasi, DM, atau group chat.

Urutan kerja wajib:

1. Baca [`blueprint.md`](./blueprint.md), terutama visi produk, prinsip keamanan, RBAC, skema data, dan roadmap.
2. Baca dokumen ini dari Bagian 1 sampai Bagian 10.
3. Audit fitur yang sudah ada di repository sebelum membuat model, route, atau komponen baru.
4. Tentukan fase pekerjaan. Jangan mengambil fitur fase berikutnya hanya karena terlihat menarik.
5. Setelah implementasi, jalankan typecheck, validasi schema, dan uji alur pengguna utama.

Jika instruksi di dokumen ini bertentangan dengan permintaan pemilik proyek, minta keputusan pemilik proyek dan catat keputusan tersebut di changelog atau commit message. Jangan mengubah prinsip keamanan, privasi, anonimitas, dan moderasi secara diam-diam.

## 2. Masalah produk yang ingin diselesaikan

Info Marhaen tidak boleh berhenti sebagai tempat membaca atau memajang artikel. Kader Gen Z perlu alasan untuk:

- kembali setiap hari atau setiap minggu;
- menunjukkan identitas, minat, dan kontribusinya;
- menyampaikan gagasan tanpa harus menulis artikel panjang;
- mendapatkan respons dari kader lain;
- menemukan komunitas berdasarkan isu, daerah, komisariat, atau kegiatan;
- merasa kontribusinya diakui dan punya dampak.

Masalah utama yang harus diselesaikan adalah belum adanya lingkaran sosial harian yang menghubungkan konten, percakapan, pengakuan, dan rasa memiliki.

## 3. Model engagement

Semua fitur engagement harus memperkuat loop berikut:

```text
Menemukan isu atau prompt
        ↓
Membaca, merespons, atau membuat suara
        ↓
Menerima komentar, apresiasi, follow, atau undangan diskusi
        ↓
Masuk ke ruang atau event yang relevan
        ↓
Kembali karena ada percakapan dan aktivitas baru
```

Empat lapisan produk:

1. **Identity** — profil kader yang lengkap, aman, dan layak dibagikan.
2. **Expression** — posting singkat, komentar, artikel, polling, dan respons isu.
3. **Interaction** — apresiasi, balasan, follow, notifikasi, dan percakapan.
4. **Belonging** — ruang berdasarkan DPC, komisariat, isu, event, atau kaderisasi.

Fitur yang tidak memperkuat salah satu lapisan tersebut harus diprioritaskan rendah.

## 4. Prinsip produk engagement

### 4.1 Aktivitas harus bermakna

Jangan memberikan poin hanya untuk klik, scroll, atau spam. Poin dan badge harus mengikuti kontribusi yang bermakna: tulisan, komentar yang tampil, diskusi, kehadiran event, atau kontribusi komunitas.

### 4.2 Posting ringan harus melengkapi artikel

Artikel adalah produk redaksi dan membutuhkan proses review. Posting kader adalah ruang ekspresi cepat. Jangan mencampur keduanya sehingga posting ringan dianggap sudah melewati proses editorial.

### 4.3 Konten dan percakapan harus punya konteks

Dorong diskusi yang terhubung ke artikel, isu, daerah, komisariat, atau event. Group chat kosong lebih buruk daripada ruang kecil yang memiliki tujuan jelas.

### 4.4 Pengguna harus punya kontrol

Pengguna harus bisa mengatur visibilitas profil, menerima atau menolak interaksi tertentu, melaporkan penyalahgunaan, memblokir akun, dan memahami kenapa sebuah konten muncul.

### 4.5 Engagement tidak boleh mengorbankan keamanan

Anonimitas tulisan, E2EE DM, privasi profil, audit akses, rate limit, dan moderasi adalah bagian dari engagement. Kader tidak akan aktif jika merasa ruang ini tidak aman.

### 4.6 Jangan mengandalkan notifikasi untuk menutup produk yang sepi

Notifikasi hanya boleh mengabarkan aktivitas yang relevan. Dilarang membuat notifikasi palsu, spam, atau sengaja menekan rasa takut kehilangan tanpa aktivitas nyata.

## 5. Prioritas fitur

### P0 — Fondasi interaksi

Fitur yang harus tersedia sebelum membangun komunitas besar:

- profil publik dengan foto, bio, DPC, komisariat, fokus isu, tulisan, posting, badge, dan statistik;
- posting ringan kader dengan batas panjang yang jelas;
- feed kader berisi posting, artikel, prompt, dan aktivitas akun yang diikuti;
- komentar dan balasan yang dimoderasi;
- apresiasi atau reaksi;
- follow kader;
- notifikasi untuk interaksi nyata;
- pelaporan, block, dan rate limit;
- halaman onboarding yang mendorong pengguna melengkapi profil dan mengikuti beberapa akun.

### P1 — Komunitas terarah

- ruang berdasarkan DPC atau komisariat;
- ruang berdasarkan isu;
- event dan RSVP;
- pinned post dan aturan ruang;
- moderator ruang;
- digest mingguan;
- polling dan prompt berkala;
- rekomendasi kader berdasarkan topik dan wilayah.

### P2 — Kolaborasi dan kedalaman

- thread diskusi;
- kolaborasi artikel;
- draft terbuka untuk review kader;
- mentor–mentee;
- tantangan menulis atau membaca;
- koleksi bacaan bersama;
- integrasi share ke media sosial;
- ranking komunitas yang transparan.

### Fitur yang ditunda

Live streaming, video pendek, marketplace, algoritma rekomendasi kompleks, dan group chat dengan banyak mode tidak boleh dikerjakan sebelum P0 aktif dan memiliki data penggunaan yang cukup.

## 6. Spesifikasi pengalaman utama

### 6.1 Onboarding kader baru

Tujuan onboarding bukan hanya membuat akun, tetapi menghasilkan interaksi pertama.

Alur minimum:

1. Lengkapi foto dan bio.
2. Pilih DPC, komisariat, dan maksimal lima fokus isu.
3. Ikuti minimal tiga kader atau ruang yang relevan.
4. Tampilkan prompt pertama.
5. Arahkan pengguna untuk menulis respons atau posting pertama.

Success state harus menunjukkan tindakan berikutnya, bukan hanya pesan “akun berhasil dibuat”.

Checklist dashboard tetap non-blocking: melengkapi bio, mengikuti minimal tiga kader, dan membuat suara pertama. Fokus isu dapat dipilih terpisah dari Pengaturan dengan maksimal lima tag editorial; pilihan dipakai untuk rekomendasi kader, privat secara default, dan hanya tampil di profil jika kader mengizinkan. Fokus isu bukan syarat menyelesaikan checklist.

Dasbor seluler menyediakan navigasi bawah persisten untuk Beranda, Suara Kader, Buat Suara, Komunitas, dan Profil kader. Tombol Buat membuka form Suara Kader secara langsung; menu sekunder seperti Pesan, Notifikasi, Kas, Tulisan, Pencapaian, Radar, dan Pengaturan tetap tersedia melalui drawer. Navigasi hanya menampilkan tujuan sosial bagi akun yang memiliki izin `artikel.buat`, menghormati safe area perangkat, dan konten diberi ruang bawah agar tidak tertutup bar.

### 6.2 Profil kader

Profil adalah identitas digital kader, bukan CV kosong. Minimal menampilkan:

- nama, username, foto, bio, daerah, DPC, komisariat;
- fokus isu;
- artikel terbit yang aman ditampilkan;
- posting terbaru;
- badge dan pencapaian;
- jumlah pengikut dan akun yang diikuti;
- kontribusi yang relevan;
- tombol ikuti dan ajak diskusi jika diizinkan;
- kontrol privasi yang mudah ditemukan.

Artikel samaran atau redaksi tidak boleh ditautkan ke identitas asli. Profil tersembunyi harus tetap menghormati aturan anonimitas dan tidak membocorkan metadata sensitif.

### 6.3 Suara Kader

Posting ringan harus terasa cepat, sederhana, dan punya alasan untuk dibalas.

Format MVP:

- teks 3–1.000 karakter;
- gambar opsional;
- tautan artikel opsional;
- tag atau isu opsional;
- apresiasi, komentar, bagikan, dan laporkan;
- status moderasi;
- timestamp dan identitas penulis sesuai pengaturan privasi.

Prompt yang baik bersifat spesifik dan membuka ruang pengalaman kader, misalnya isu daerah, pengalaman kaderisasi, atau respons terhadap artikel.

### 6.4 Feed

Feed awal harus dapat dijelaskan, bukan black box. Urutan MVP:

1. posting terbaru dari akun yang diikuti;
2. artikel terbaru dan artikel terkait;
3. prompt atau event aktif;
4. posting publik kader lain yang aman ditampilkan.

Hindari ranking berbasis engagement semata karena dapat mengangkat kontroversi, spam, atau brigading. Sediakan tab “Mengikuti” dan “Terbaru” agar pengguna memiliki kontrol.

Feed menyediakan tab “Mengikuti” dan “Terbaru” untuk posting Suara Kader, serta menggabungkan artikel terbit, prompt aktif, dan agenda mendatang dalam urutan waktu. Prompt dan agenda hanya ditampilkan kepada anggota ruang terkait; agenda dibatasi ke 30 hari mendatang. Nama penulis artikel mengikuti aturan byline yang menjaga anonimitas.

Saran awal kader menggunakan fokus isu yang dipilih pengguna untuk memprioritaskan profil yang secara sukarela menampilkan topik serupa. Jika tidak ada kecocokan, saran dilengkapi kader aktif terbaru; topik privat pengguna lain tidak dipakai untuk rekomendasi.

### 6.5 Ruang komunitas

Group chat tidak boleh dimodelkan sebagai DM dengan anggota tambahan. DM saat ini adalah percakapan 1-on-1 dan memiliki kebutuhan E2EE sendiri. Ruang komunitas harus memiliki model, izin, moderator, retensi, dan desain enkripsi yang jelas.

Setiap ruang minimal memiliki:

- nama, tujuan, deskripsi, dan topik;
- jenis ruang: DPC, komisariat, isu, atau event;
- admin dan moderator;
- anggota dan aturan bergabung;
- pinned post;
- mute, report, block, dan pengelolaan anggota;
- kebijakan retensi pesan;
- indikator aktivitas terakhir.

Mulai dari sedikit ruang yang benar-benar memiliki pengelola. Jangan membuat ratusan ruang kosong secara otomatis.

Implementasi awal menyediakan ruang isu yang dibuat pengelola, memakai tag editorial sebagai konteks, serta keanggotaan sukarela untuk kader aktif. Daftar anggota tidak dipublikasikan; hanya jumlah anggota yang ditampilkan. Pengelola dapat menyematkan satu pengumuman teks yang diaudit. Ruang belum menyediakan postingan bebas, chat, atau pesan; fitur itu menunggu rancangan moderasi, retensi, dan enkripsi yang terpisah dari DM E2EE.

Agenda event per ruang dapat dibuat moderator atau pengelola komunitas. Hanya anggota ruang yang dapat melihat agenda dan RSVP; yang ditampilkan hanya jumlah peserta, bukan identitasnya. RSVP tidak dibatasi kapasitas pada tahap ini, dapat dibatalkan oleh kader, dan acara mendatang dapat dibatalkan moderator dengan jejak audit. Waktu ditampilkan dalam WIB. Acara tidak menggantikan fitur chat ruang.

Pengumuman sematan dapat dibuat, diedit, disematkan kembali, atau dilepas oleh moderator/pengelola; tautan opsional dibatasi ke HTTP(S). Pengumuman hanya tampil pada halaman ruang yang hanya bisa diakses anggota dan pengelola.

Digest komunitas berjalan setiap Senin pukul 16.00 WIB melalui Vercel Cron dan hanya membuat satu notifikasi in-app bila ada acara mendatang dalam 7 hari atau pengumuman yang diperbarui pada minggu sebelumnya. Digest tidak dikirim lewat email, dapat dimatikan per akun, dan memakai kunci idempotensi agar retry cron tidak menggandakan pesan.

Polling ruang tersedia untuk mengumpulkan satu pilihan dari setiap anggota aktif. Moderator atau pengelola dapat membuat polling dengan 2–6 pilihan; polling otomatis ditutup setelah 7 hari, anggota dapat mengubah suara sebelum ditutup, dan hasil agregat baru terlihat setelah memilih atau polling ditutup. Identitas pemilih tidak ditampilkan.

Prompt komunitas diterbitkan manual oleh moderator/pengelola, satu prompt per ruang setiap 7 hari, dan aktif selama 7 hari. Anggota aktif dapat mengirim satu respons 3–1.000 karakter dan mengeditnya sampai prompt ditutup. Respons hanya dapat dilihat anggota/pengelola ruang; riwayat prompt dan respons tetap tersedia pada halaman ruang. Anggota dapat menghapus respons sendiri, memblokir akun tetap menyembunyikan responsnya, dan respons dapat dilaporkan serta disembunyikan moderator dengan jejak audit.

## 7. Data, API, dan arsitektur

Sebelum menambah model, cari model yang sudah ada di [`prisma/schema.prisma`](./prisma/schema.prisma), helper di [`lib/`](./lib), dan route terkait. Jangan membuat duplikasi user, notifikasi, komentar, atau reaction tanpa alasan yang terdokumentasi.

Entitas engagement yang direkomendasikan:

```text
PostinganKader
ReaksiPostingan
KomentarPostingan
Ruang
AnggotaRuang
ModeratorRuang
PesanRuang
Event
KeikutsertaanEvent
```

Setiap endpoint wajib:

- memvalidasi sesi aktif dan permission;
- memvalidasi panjang dan bentuk input di server;
- menerapkan rate limit pada aksi yang dapat dispam;
- tidak mempercayai data dari client;
- tidak membocorkan identitas penulis anonim;
- mengembalikan pesan error yang aman dan dapat dipahami;
- mencatat aktivitas penting secara idempotent bila masuk gamifikasi.

Untuk operasi reaction, gunakan unique constraint per pengguna dan konten agar klik berulang tidak menggandakan data. Untuk feed, gunakan pagination atau cursor saat volume mulai bertambah.

Diskusi Suara Kader mendukung balasan satu tingkat pada komentar. Balasan selalu terkait pada komentar utama, ditampilkan berkelompok, dan tidak dapat dibuat untuk komentar tersembunyi atau komentar dari postingan lain. Penulis komentar utama dan pemilik postingan menerima notifikasi balasan, kecuali mereka adalah penulis balasan itu sendiri.

Komentar dan balasan Suara Kader dapat dilaporkan oleh kader selain penulisnya, dibatasi 10 laporan per jam per akun. Laporan tampil pada panel moderasi admin dan dapat disembunyikan, ditampilkan kembali, ditandai selesai, atau dihapus; semua tindakan admin dicatat pada audit log.

Notifikasi in-app tahap awal mencakup follow, komentar, dan apresiasi pada Suara Kader; aksi milik sendiri dan pembatalan follow/apresiasi tidak mengirim notifikasi. Pengiriman email, WhatsApp, preferensi kanal, serta notifikasi untuk artikel masih di luar batch ini.

## 8. Gamifikasi dan moderasi

### 8.1 Gamifikasi

Badge harus memberi pengakuan terhadap kontribusi, bukan memancing spam. Contoh kategori:

- Penulis pertama.
- Konsisten berdiskusi.
- Penggerak ruang.
- Kontributor event.
- Kader dengan kontribusi lintas wilayah.

Leaderboard harus transparan: jelaskan aktivitas yang dihitung, periode, pengecualian anonim, dan cara menangani konten yang dihapus. Perbandingan sosial boleh dipakai sebagai motivasi yang sehat: tunjukkan posisi kader sendiri, jarak poin menuju kelompok berikutnya/lima besar, serta tindakan konkret untuk mengejar. Jangan memakai bahasa yang mempermalukan, menyebut kader pasif sebagai pecundang, membuat hitung mundur palsu, atau menyiratkan aktivitas yang tidak benar-benar terjadi. Beri ruang untuk kader yang tidak ingin dibandingkan melalui kontrol privasi leaderboard yang sudah tersedia.

Ringkasan dashboard menampilkan lima kader teratas dan, bila kader berada di luar lima besar, posisi pribadi serta selisih poin menuju ambang lima besar. Posisi/selisih hanya ditampilkan ketika akun memenuhi syarat leaderboard dan datanya tersedia; data kosong harus menjadi ajakan kontribusi yang jujur, bukan angka perkiraan. Tombol tindakan mengarah ke pembuatan Suara Kader. Baris pengguna sendiri ditandai secara halus ketika masuk lima besar.

Ringkasan utama dashboard memakai hierarki “pekan kader”: sapaan, periode yang jelas, poin/aktivitas minggu berjalan, perubahan poin dibanding pekan sebelumnya, lalu aksi utama Suara Kader dan Komunitas (hanya untuk akun berizin). Perbandingan periode harus netral saat poin turun dan tidak ditampilkan jika data pembanding gagal dimuat. Kartu peringkat, streak, dan badge menjadi tingkat informasi kedua. Papan kontribusi tampil sebelum Radar Narasi. Tujuan mingguan personal yang dapat dipilih pengguna masih menjadi kandidat fase berikutnya dan tidak boleh dibuat sebagai target wajib tanpa validasi pengguna.

### 8.2 Moderasi

Setiap fitur sosial wajib memiliki:

- tombol laporkan;
- status moderasi;
- block atau mute sesuai konteks;
- rate limit;
- panel admin untuk meninjau laporan;
- jejak audit untuk tindakan moderator;
- aturan banding atau pemulihan bila konten keliru diturunkan.

Panel `/admin/komentar` memoderasi komentar artikel dan menyediakan antrean laporan terpisah untuk komentar Suara Kader beserta konteks postingan.

Jangan menambahkan fitur viral sebelum jalur moderasi minimum tersedia.

Blokir kader tahap awal tersedia dari profil publik dan Pengaturan. Blokir dua arah menyembunyikan profil, posting, komentar, dan saran akun satu sama lain; menghentikan follow serta interaksi baru di Suara Kader dan DM; dan menghapus relasi follow yang sudah ada. Riwayat DM lama tetap dapat dibaca, dan unblock tidak memulihkan follow. Akun nonaktif tetap bisa di-unblock dari Pengaturan. Blokir belum menghapus notifikasi lama atau memoderasi konten artikel.

Fokus isu menggunakan tag editorial yang dikelola admin, dibatasi maksimal lima pilihan per kader, dan ditampilkan di profil hanya setelah opt-in. Preferensi ini dapat digunakan untuk personalisasi saran tanpa membuka topik privat kepada kader lain.

## 9. Metrik keberhasilan

Pantau metrik berikut secara mingguan:

- profile completion rate;
- waktu dari registrasi ke interaksi pertama;
- penggunaan navigasi utama seluler dan rasio pembukaan form Buat Suara;
- persentase pengguna yang membuat posting pertama;
- posting aktif per minggu;
- komentar per posting;
- persentase pengguna yang mengikuti akun lain;
- D1, D7, dan D30 retention;
- pengguna aktif mingguan dan bulanan;
- event RSVP dan kehadiran aktual;
- ruang aktif versus ruang kosong;
- notifikasi yang dibuka;
- laporan penyalahgunaan dan waktu penyelesaiannya.

Jangan menganggap jumlah pageview sebagai engagement yang sehat. Engagement sehat menghasilkan kontribusi, respons, hubungan, dan kunjungan ulang yang bermakna.

## 10. Checklist implementasi untuk AI atau manusia

Sebelum coding:

- [ ] Membaca [`blueprint.md`](./blueprint.md) dan dokumen ini.
- [ ] Mengidentifikasi fitur dan model yang sudah ada.
- [ ] Menentukan fase P0, P1, atau P2.
- [ ] Menulis acceptance criteria singkat.
- [ ] Menentukan dampak terhadap privasi, anonimitas, RBAC, dan moderasi.

Saat coding:

- [ ] Mengikuti konvensi folder dan penamaan repository.
- [ ] Memakai helper auth/session yang sudah ada.
- [ ] Memvalidasi input di server.
- [ ] Menambahkan migration bila schema berubah.
- [ ] Menambahkan notifikasi hanya untuk aktivitas nyata.
- [ ] Tidak merusak E2EE DM atau jalur anonimitas artikel.
- [ ] Menjaga tampilan mobile dan aksesibilitas dasar.

Sebelum menyerahkan pekerjaan:

- [ ] Menjalankan `npm run typecheck`.
- [ ] Menjalankan `npx prisma validate` bila schema berubah.
- [ ] Menjalankan lint dan membedakan error baru dari error lama.
- [ ] Menguji alur login, pengguna tanpa izin, pengguna tersembunyi, dan konten anonim.
- [ ] Menguji rate limit, report, dan validasi input.
- [ ] Menjelaskan file yang berubah, migration yang diperlukan, dan risiko yang masih terbuka.

## 11. Keputusan awal yang disepakati

- Pusat engagement adalah feed + Suara Kader + profil, bukan group chat semata.
- Artikel tetap melewati alur redaksi; posting ringan tidak menggantikannya.
- Group chat dibangun sebagai Ruang dengan konteks, bukan perluasan diam-diam dari DM 1-on-1.
- Profil tersembunyi dan artikel anonim harus tetap aman dari leaderboard, pencarian, link, dan metadata publik.
- Setiap fitur sosial wajib memiliki moderasi dasar.
- Prioritas ditentukan dari dampak terhadap kontribusi dan retensi, bukan dari banyaknya fitur.

### Catatan pembaruan blueprint

- 2026-12-10: navigasi bawah seluler dasbor ditambahkan sebagai pintasan untuk Beranda, Suara Kader, Buat Suara, Komunitas, dan Profil. Drawer tetap menjadi akses untuk menu sekunder.
- 2026-12-10: ringkasan dashboard diperjelas dengan status leaderboard personal, jarak menuju lima besar, highlight diri di papan, dan CTA kontribusi saat papan kosong. Perbandingan sosial wajib akurat, transparan, dan memotivasi tanpa mempermalukan kader.
- 2026-12-10: dashboard ringkasan ditata ulang dengan sapaan/periode, poin dan aktivitas pekan ini, perbandingan poin pekan-ke-pekan yang netral, CTA Suara Kader/Komunitas sesuai izin, tiga kartu pencapaian sekunder, serta papan kontribusi sebelum Radar Narasi.
