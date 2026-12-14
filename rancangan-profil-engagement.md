# Rancangan Profil Kader untuk Engagement

**Tanggal:** 14 Desember 2026  
**Status:** Rancangan produk berdasarkan audit repository dan riset sekunder; perlu divalidasi dengan kader GMNI sebelum implementasi penuh.

## Ringkasan keputusan

Profil kader jangan dibuat seperti CV atau halaman angka. Jadikan profil sebagai **beranda identitas dan kontribusi** yang menjawab tiga hal dalam beberapa detik:

1. Siapa kader ini dan isu apa yang ia pedulikan?
2. Apa yang sedang ia kerjakan/bagikan?
3. Apa langkah paling relevan yang bisa saya lakukan sekarang?

Ubah setiap elemen pasif menjadi pintu ke tindakan: statistik menuju daftar kontribusi, topik menuju ruang isu, badge menuju cerita pencapaian, dan snackbar menuju tindakan yang sesuai konteks. Retensi yang sehat datang dari percakapan dan rasa memiliki, bukan streak paksa atau notifikasi manipulatif.

## Audit kondisi sekarang

### Yang sudah ada

- Halaman profil publik menampilkan nama, username, foto, peran, daerah/organisasi, fokus isu, bio, tombol follow/DM, statistik artikel/dibaca/komentar/pengikut, catatan Suara Kader, lencana, dan tulisan.
- Ada navigasi anchor Ringkasan, Catatan, Lencana, dan Tulisan.
- Profil pemilik punya panel konsistensi pribadi; profil kosong memiliki CTA untuk menulis.
- Pengaturan mencakup profil dan kontrol tersembunyi. Artikel samaran/redaksi dikecualikan dari profil; ini harus dipertahankan.
- Blueprint engagement sudah menetapkan identitas, ekspresi, interaksi, dan rasa memiliki sebagai empat lapisan produk serta menganjurkan follow, posting ringan, ruang isu, prompt, dan kontrol privasi.

### Friksi dan peluang

- Profil lebih kuat sebagai arsip dibanding sebagai titik mulai aktivitas. Statistik “dibaca/komentar” hanya angka; badge tidak membawa ke langkah berikut; fokus isu belum menjadi navigasi ke ruang/agenda terkait.
- Catatan profil hanya menampilkan teks dan hitungan, sementara percakapan aslinya berada di feed. Jembatan “Buka percakapan” perlu membuka post yang tepat, bukan sekadar halaman feed umum.
- CTA utama belum konsisten menurut konteks. Pemilik, pengikut, dan pengunjung baru seharusnya melihat langkah berbeda.
- Empty state sudah memberi CTA menulis, tetapi belum memandu pilihan ringan lain seperti menjawab prompt, ikut ruang, atau melengkapi identitas.
- Komponen Toast saat ini hanya menampilkan pesan teks 4 detik (`ToastProvider`); tidak mendukung tautan, undo, atau CTA. Tombol follow memiliki pesan error inline dan tidak memberi konfirmasi sukses lewat toast. Jika yang dimaksud “snackbar profil” adalah snackbar setelah aksi profil, temuan ini cocok: ada umpan balik, tetapi belum ada jalur lanjut.
- Halaman live yang dibagikan gagal dimuat saat audit (error React #441 dan satu respons 401), sehingga tampilan profil live tidak bisa dipakai sebagai validasi visual. Ini masalah runtime terpisah dari rancangan engagement dan perlu diperiksa tersendiri.

## Prinsip desain untuk kader muda

- **Identitas autentik, bukan gamifikasi kosong:** biarkan kader mengekspresikan minat, karya, organisasi, dan kontribusi dengan bahasa sendiri.
- **Interaksi ringan, bernilai:** satu prompt spesifik atau apresiasi relevan lebih baik daripada meminta artikel panjang.
- **Rasa memiliki yang nyata:** bantu orang menemukan kader, ruang, isu, dan agenda yang relevan; jangan tampilkan daftar ruang kosong.
- **Transparan dan dapat dikontrol:** jelaskan visibilitas, alasan rekomendasi, dan konsekuensi publikasi; minat topik tetap privat secara default.
- **Mobile-first dan cepat dipindai:** ringkasan identitas dan satu CTA terlihat pertama; bagian lain dapat dijelajahi tanpa dinding teks.
- **Engagement sehat:** jangan mengoptimalkan waktu layar, ranking popularitas, atau streak harian sebagai tujuan. Ukur koneksi bermakna, respons yang diterima, dan kunjungan ulang sukarela.

## Rancangan pengalaman

### 1. Bagian atas: “kartu identitas gerakan”

Urutan: foto/avatar, nama + username, komisariat/DPC, bio pendek, hingga 3 isu publik, lalu CTA kontekstual.

- Profil sendiri: **Edit profil** dan **Lihat sebagai publik**.
- Pengunjung belum mengikuti: **Ikuti** sebagai CTA utama; **Ajak diskusi** sekunder bila DM diizinkan.
- Sudah mengikuti: **Lihat suara terbaru** atau **Ajak diskusi**.
- Jangan menampilkan angka reputasi besar di atas nama. Statistik bukan penilaian kualitas kader.

### 2. Ringkasan kontribusi yang dapat dibuka

Empat kartu maksimum: Suara Kader, tulisan terbit, komentar tampil, pengikut. Setiap kartu mengarah ke daftar/anchor dengan filter yang tepat. Angka dibaca bersifat opsional: hindari menjadikannya kompetisi dan hanya tampilkan bila definisi metriknya jelas.

### 3. “Sedang diperjuangkan” dan fokus isu

Tampilkan isu publik sebagai chip interaktif. Klik isu membuka halaman ruang/topik (atau pencarian isu jika ruang belum ada), dengan agenda/prompt yang relevan. Jika belum ada ruang, berikan state bermakna: “Belum ada ruang aktif untuk isu ini” + CTA usulkan/mulai diskusi yang sesuai izin.

### 4. Tab aktivitas

Gunakan tab/anchor yang jelas: **Suara**, **Tulisan**, **Lencana**. Urutkan terbaru; pin satu kontribusi pilihan pemilik (opsional, satu saja). Pada tiap Suara Kader, tampilkan konteks isu, waktu, jumlah respons, dan tautan **Buka percakapan** yang menuju post spesifik. Jangan menautkan tulisan anonim ke identitas asli.

### 5. Bukti kontribusi, bukan leaderboard

Lencana menyebut perilaku yang dihargai (mis. membantu diskusi, menulis, hadir di ruang) dan tautan “cara mendapatkannya”. Pencapaian pribadi boleh terlihat pada profil sendiri; papan peringkat bersifat opt-in/terpisah. Jangan memberi poin untuk klik, scroll, atau volume komentar tanpa kualitas.

### 6. Snackbar yang benar-benar mengantar

Jadikan snackbar feedback kontekstual, bukan tempat menumpuk menu. Bentuk: **pesan singkat + satu CTA + tutup/undo bila relevan**, durasi cukup untuk dibaca, keyboard-accessible, dan tetap punya status inline sebagai fallback.

Contoh:

- Follow sukses: “Kamu mengikuti Alex.” **Lihat suara terbaru** → profil/feed yang tepat.
- Berhenti mengikuti: “Tidak mengikuti Alex lagi.” **Urungkan**.
- Profil tersimpan: “Profil diperbarui.” **Lihat profil publik**.
- Salin tautan: “Tautan profil disalin.” **Bagikan** bukan CTA kedua bila aksi sudah selesai; sediakan CTA ini hanya bila ada share sheet.
- Error: “Belum tersimpan. Coba lagi.” **Coba lagi** bila operasi aman diulang.

Jangan membuat snackbar memaksa perpindahan halaman. CTA harus opsional; jika pengguna tidak memilihnya, mereka tetap di konteks semula.

## Alur inti

```text
Melihat profil → memahami identitas/isu → follow atau buka karya
      → masuk ke percakapan spesifik / ruang isu
      → memberi respons → mendapat balasan nyata
      → kembali melalui aktivitas yang relevan
```

Snackbar melayani transisi setelah aksi, bukan menjadi fondasi loop. Loop utama tetap karya dan percakapan.

## Prioritas implementasi

### P0 — perbaikan arah dan kejelasan (estimasi 1 sprint kecil)

1. Tetapkan CTA kontekstual profil sendiri vs orang lain.
2. Pastikan “Buka percakapan” membuka post spesifik; jika belum mendukung deep link, tambahkan target/anchor stabil di feed.
3. Perkaya Toast dengan `actionLabel`, `href` atau callback, dan `undo`; batasi satu aksi per snackbar. Hubungkan aksi follow/edit/copy ke pesan yang relevan.
4. Buat chip fokus isu sebagai tautan ke ruang/pencarian isu yang tersedia, dengan fallback empty state.
5. Audit error live halaman profil #441/401 sebelum menilai UX yang dirilis.

### P1 — profil yang mengundang kembali (setelah P0)

1. Tab/segmented navigation Suara–Tulisan–Lencana, menjaga URL/anchor dan aksesibilitas.
2. Pin satu kontribusi; tampilkan konteks isu dan respons nyata pada kartu aktivitas.
3. Sediakan prompt diskusi yang relevan pada profil pemilik yang kosong/baru, tanpa memaksa membuat artikel.
4. Tambahkan “kader/ruang terkait” berbasis fokus publik, daerah, serta pilihan pengguna; alasan rekomendasi ditampilkan dan dapat diatur.
5. Profil sebagai share card/link preview yang menghormati profil tersembunyi serta artikel samaran.

### P2 — setelah ada sinyal pemakaian

- Kalender kontribusi/rekap bulanan privat yang menonjolkan keragaman kontribusi, bukan streak.
- Kolaborasi tulisan, mentor–mentee, event RSVP, dan koleksi bacaan bersama; hanya bila ada moderator/pengelola aktif.
- Eksperimen personalisasi feed/profil menggunakan data agregat dan kontrol opt-out.

## Metrik dan eksperimen

**North star:** proporsi kader aktif mingguan yang menerima respons bermakna (balasan/apresiasi substantif/undangan ruang) pada kontribusi mereka.

Metrik pendamping:

- profil → follow rate; profil → buka percakapan; percakapan → respons pertama;
- persentase profil yang menampilkan minimal satu karya/isu publik (tanpa menjadikan kelengkapan wajib);
- kontribusi pertama dalam 7 hari sejak onboarding;
- D7/D30 kembali dengan aksi bermakna;
- klik CTA snackbar dan undo (dipantau agar CTA tidak mengganggu);
- laporan, blokir, mute, dan keluhan privasi sebagai guardrail.

Eksperimen pertama: A/B tampilan CTA profil (follow vs lihat suara terbaru setelah follow), ukur respons percakapan 7 hari, bukan click-through semata. Jalankan wawancara 5–8 kader lintas komisariat/tingkat pengalaman dan uji prototype mobile sebelum produksi. Hindari mengasumsikan semua Gen Z punya preferensi yang sama.

## Privasi, keamanan, dan moderasi

- Pertahankan kebijakan profil tersembunyi, block, DM permission, serta anonimitas artikel samaran/redaksi.
- Fokus isu adalah privat sampai pengguna memilih menampilkannya.
- Statistik agregat tidak boleh membocorkan data sensitif; jangan menampilkan daftar anggota ruang privat.
- Batasi pin dan edit agar tidak membuka permukaan spam; semua aksi sosial tetap tunduk pada rate limit, report, dan moderasi.
- Preview/link-share profil tersembunyi tidak boleh membocorkan nama/bio pada metadata.

## Riset sekunder dan keterbatasan

Rancangan ini memakai riset sekunder sebagai arah hipotesis, bukan bukti bahwa satu desain pasti berhasil untuk kader Indonesia:

- [Pew Research Center — Teens, Social Media and Technology 2024](https://www.pewresearch.org/internet/2024/12/12/teens-social-media-and-technology-2024/) memetakan intensitas dan platform yang dipakai remaja AS. Implikasi: pengalaman mobile dan pola sosial digital penting; angka AS tidak boleh digeneralisasi langsung ke kader Indonesia.
- [Deloitte — 2024 Digital Media Trends](https://www.deloitte.com/us/en/insights/industry/technology/digital-media-trends-consumption-habits-survey.html) membahas kebiasaan media generasi muda dan nilai koneksi/komunitas pada platform digital. Implikasi: profil lebih berguna bila menghubungkan identitas ke orang dan percakapan, bukan hanya katalog pencapaian.
- Dokumen produk internal [blueprint_engagement.md](./blueprint_engagement.md) dan [blueprint.md](./blueprint.md) lebih relevan untuk batas keamanan serta konteks GMNI: kontribusi bermakna, ruang terarah, transparansi, privasi, dan larangan notifikasi manipulatif.

**Belum dilakukan:** riset lapangan langsung dengan pengguna. Sebelum menetapkan istilah, badge, dan struktur final, validasi melalui wawancara, observasi tugas, dan prototype test dengan kader aktif/nonaktif.

## Definisi selesai untuk P0

- Setiap CTA/snackbar berujung pada tindakan yang jelas dan valid, bukan tautan umum yang kehilangan konteks.
- Pengguna dapat lanjut atau mengabaikan snackbar tanpa terpaksa berpindah.
- Aksi gagal memiliki retry/feedback yang jelas dan aksesibel.
- Tidak ada kebocoran profil tersembunyi atau identitas artikel anonim.
- Jalur dari profil ke satu percakapan spesifik dapat dituntaskan di layar ponsel.
