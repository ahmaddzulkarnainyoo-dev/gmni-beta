# Laporan riset & rencana UX beranda dashboard kader

**Tanggal:** 15 Desember 2026  
**Ruang lingkup:** Beranda `/dasbor` dan leaderboard mini di beranda. Beranda publik portal tidak termasuk.

## Ringkasan eksekutif

Dashboard sudah menyediakan fondasi yang tepat: sapaan dan konteks pekan, CTA Buat Suara Kader, poin dan aktivitas, onboarding jaringan, pencapaian, papan lima besar, serta pintasan Radar. Blueprint engagement juga sudah menetapkan prinsip leaderboard sehat: transparan, berbasis kontribusi nyata, menjaga privasi, menonjolkan posisi kader sendiri, dan memberi langkah konkret.

Masalah utamanya bukan kekurangan fitur. Hierarki masih terasa seperti tumpukan kartu; poin/peringkat muncul berulang; dan leaderboard yang sudah berisi belum cukup kuat sebagai ajakan kontribusi. Arah visual yang disarankan adalah **editorial gerakan yang lebih premium**—tipografi, ruang, kontras, dan motion yang rapi—bukan mengubah dashboard menjadi SaaS dengan gradient/animasi dekoratif.

**Sasaran desain:** kader cepat paham apa yang terjadi pekan ini, melihat dampak kontribusinya, lalu mengambil satu langkah menulis atau berdiskusi; setelah mendapat respons nyata, ada alasan relevan untuk kembali.

## Audit kondisi sekarang

Temuan dari source lokal [halaman dashboard](./app/(dasbor)/dasbor/page.tsx), [onboarding engagement](./components/dasbor/OnboardingEngagement.tsx), [halaman leaderboard publik](./app/(publik)/leaderboard/page.tsx), dan struktur halaman live yang dibagikan:

1. **Alur sudah masuk akal, tetapi bobot antarbagian mirip.** Urutan: hero, onboarding bila belum selesai, tiga kartu pencapaian, mini leaderboard, lalu Radar. Banyak panel menggunakan kartu/border, jadi aksi utama tidak selalu menjadi pusat.
2. **CTA menulis tersedia, tetapi leaderboard belum menutup loop.** Tombol “Buat Suara Kader” ada di hero/onboarding; papan berisi hanya menawarkan “Papan Penuh”. Orang yang terpicu oleh ranking harus mencari sendiri langkah berikutnya.
3. **Poin/peringkat berpotensi repetitif.** Poin muncul di hero, peringkat di kartu pencapaian dan papan. Ruang itu bisa lebih berguna untuk menjelaskan kontribusi yang dihitung, progres, dan aksi berikutnya.
4. **Mini leaderboard mudah dibaca tetapi belum punya hierarki khas.** Maksimal lima baris sederhana, tanpa avatar/foto; baris diri diberi tint merah muda. Halaman leaderboard penuh sudah membedakan tiga teratas, sehingga beranda dapat memakai bahasa visual yang sama secara ringkas.
5. **State penting sudah ditangani kode.** Termasuk query gagal, papan kosong, pengguna di luar lima besar, profil yang tidak tampil karena privasi, dan sorotan baris diri. Semua harus tetap ada.
6. **Snapshot live yang ditinjau menampilkan satu kontributor dan posisi `#1`.** Ini bisa jadi data lingkungan/demo yang tipis; jangan mengasumsikan papan selalu hanya berisi satu orang. Desain perlu tetap meyakinkan pada 0, 1, 2–4, dan 5+ kontributor.
7. **Onboarding bisa memakan ruang bagi pengguna lama.** Tiga langkahnya membantu pengguna baru, tetapi berpotensi mendorong konteks pekan dan leaderboard ke bawah bagi pengguna yang kembali.

## Riset dan implikasi

- Studi survei CHI 2017 menemukan persepsi leaderboard dipengaruhi posisi pengguna dan domain; responden menilainya paling positif pada fitness dan paling rendah pada jejaring sosial. Penulis menyarankan mempertimbangkan fairness aturan, hubungan antarpeserta, dan cara posisi pengguna dikomunikasikan. **Implikasi:** jangan menganggap kompetisi umum otomatis meningkatkan engagement; tonjolkan kontribusi dan koneksi bermakna, bukan identitas “kalah/tertinggal”. [Jia, Liu, Yu & Voida, “Designing Leaderboards for Gamification”](https://doi.org/10.1145/3025453.3025826)
- Tinjauan sistematis 2024 tentang leaderboard di pendidikan tinggi menemukan dampaknya terhadap performa, motivasi, dan engagement beragam serta bergantung desain. Aturan poin yang tidak jelas dapat membingungkan; tujuan spesifik dengan feedback dapat lebih baik daripada leaderboard saja. Bukti ini **bukan** studi portal kader, tetapi memberi prinsip yang patut diuji. [Li et al., *Journal of Computer Assisted Learning*](https://doi.org/10.1111/jcal.13077)
- Animasi interaksi yang non-esensial sebaiknya dapat dikurangi/dinonaktifkan bagi pengguna yang sensitif terhadap gerak. Kriteria W3C terkait berada pada Level AAA. [W3C WCAG 2.2 — Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)

## Konsep UX yang disarankan

### 1. Hero “Pekanmu di gerakan”

- Pertahankan sapaan dan konteks pekan, tetapi rapikan menjadi satu panel editorial yang punya fokus jelas.
- Gunakan satu metrik utama (aktivitas/poin pekan ini), lalu tampilkan pembanding sebagai informasi sekunder.
- Satu CTA dominan: “Tulis Suara Kader” atau “Lanjutkan kontribusi”, sesuai state, tetap memakai alur tulis yang ada.
- Komunitas/tulisan panjang menjadi aksi sekunder, tidak bersaing dengan CTA utama.
- Kurangi pengulangan angka yang sama; jangan sembunyikan definisi poin atau status saat data gagal.

### 2. Leaderboard mini yang mengundang kontribusi

- Beri judul dan periode yang menjelaskan konteks, misalnya **“Kontribusi pekan ini”**; aturan poin tetap jelas dan dapat ditautkan.
- Jika ada tiga atau lebih kader, tampilkan tiga teratas dengan hierarki ringkas: posisi, nama, poin, dan jenis kontribusi. Jangan membuat podium untuk satu orang.
- Sorot kader sendiri dengan label **Kamu** serta posisi/selisih yang akurat. Pertahankan aturan opt-out dan privasi.
- Tambahkan CTA setelah daftar: **“Tulis kontribusi berikutnya”** menuju `/dasbor/feed#buat-suara`. Ini menutup loop tanpa menjanjikan bahwa satu tulisan pasti menaikkan ranking.
- Untuk posisi di luar top-5, tampilkan jarak ke ambang lima besar hanya jika data dan definisinya akurat. Untuk posisi di top-5, beri status diri dan CTA tanpa urgensi palsu.
- Untuk satu kontributor, katakan “1 kader sudah berkontribusi pekan ini”, bukan menjual posisi #1 seolah kompetisi besar.

### 3. Beranda sebagai alasan untuk kembali

- Jika notifikasi/respons yang memang sudah tersedia menunjukkan komentar atau apresiasi baru, angkat satu kabar bermakna. Bila tidak ada, jangan mengarang aktivitas; tampilkan status tenang dan CTA menulis/diskusi.
- Onboarding selesai tidak perlu terus mengambil ruang; ringkas atau sembunyikan setelah tugasnya tuntas.
- Bila data sudah tersedia, rangkum kontribusi pekanan (tulisan/komentar dan respons yang diterima), bukan menambahkan kalender atau target harian baru.
- Hindari streak yang menghukum saat absen, notifikasi buatan, hitung mundur palsu, dan bahasa yang mempermalukan peringkat bawah.

### 4. Arah visual “premium editorial”

- Pertahankan merah GMNI, hitam, dan warna kertas; gunakan merah sebagai aksen tindakan/status, bukan untuk semua label.
- Tegaskan hierarki: hero gelap sebagai pembuka, bidang terang untuk data, leaderboard sebagai modul utama, Radar sebagai sekunder.
- Tambahkan whitespace dan grid konsisten; kurangi border tebal/shadow yang sama pada setiap panel.
- Serif untuk headline/nilai penting, sans untuk isi, mono hanya untuk metadata kecil.
- Pakai avatar yang memang tersedia dengan fallback inisial; jangan memakai avatar palsu. Pastikan nama dan target klik jelas di mobile.
- Motion mikro: hover/focus dan perubahan progress singkat saat nilai berubah. Hindari confetti berulang, parallax, animasi scroll yang menggeser layout, dan angka berdenyut.
- Hormati `prefers-reduced-motion`, fokus keyboard, dan jangan mengandalkan warna saja untuk menyampaikan status.

## Rencana bertahap

### P0 — Validasi data dan baseline

1. Verifikasi definisi peringkat, agregasi poin, batas periode WIB, aturan anonimitas/privasi, dan state opt-out.
2. Audit analytics yang sudah tersedia. Jika event belum ada, sepakati event minimum tanpa mengumpulkan isi tulisan privat.
3. Rekam baseline 2–4 minggu atau sampai volume cukup: dashboard → CTA tulis → mulai form → submit/terbit, respons yang diterima, dan retention D7.
4. Buat wireframe mobile/desktop untuk papan kosong, satu orang, 3+, posisi top-5/di luarnya, dan data gagal.

### P1 — Hierarki dan leaderboard

1. Tata ulang hero menjadi “Pekanmu” dengan satu CTA dominan dan fokus metrik pekan.
2. Kurangi duplikasi kartu peringkat/poin dengan mini-board; tiap modul harus punya fungsi berbeda.
3. Beri mini leaderboard identitas visual ringkas untuk top-3, sorotan kader sendiri, periode/aturan poin, dan CTA menulis.
4. Pertahankan seluruh state privasi, error, dan data yang sudah ditangani.
5. Ringkas onboarding bagi pengguna lama; jangan sampai mengambil fokus beranda setelah selesai.

### P2 — Motion dan responsive

1. Poles hover/focus/pressed states dan transisi ringan (sekitar 150–220 ms), tanpa menunda navigasi.
2. Cek 360 px, 768 px, dan desktop; termasuk nama panjang, nilai besar, dan daftar 0–5+ orang.
3. Verifikasi kontras, keyboard, label screen reader, reduced motion, serta tidak ada layout shift.

### P3 — Eksperimen

1. Bandingkan desain baru dengan baseline pada kelompok setara; jangan mengubah skema poin bersamaan agar efek UI dapat dibaca.
2. Analisis pengguna baru/kembali dan posisi leaderboard secara terpisah.
3. Pertahankan perubahan bila kontribusi yang dipublikasikan/direspons meningkat tanpa meningkatkan spam, laporan moderasi, atau rasa tertekan menurut feedback.

## Ukuran keberhasilan

**Metrik utama:** proporsi sesi beranda yang berujung pada kontribusi bermakna dalam tujuh hari. Definisi kontribusi harus mengikuti aturan produk yang berlaku (Suara Kader, komentar yang tampil, atau artikel terbit).

Metrik pendamping:

- Funnel klik CTA → mulai form → submit/terbit (bukan klik semata).
- Kontribusi baru yang menerima balasan/apresiasi bermakna.
- Retensi D7 kader yang sudah berkontribusi dibanding baseline.
- Klik papan/profil kader lain sebagai indikator koneksi, bukan tujuan tunggal.
- Waktu menemukan CTA pertama dan keberhasilan task di mobile.
- Guardrail: laporan moderasi per kontribusi, keluar dari alur, error data leaderboard, serta feedback pengguna tentang tekanan kompetitif.

Jangan jadikan durasi sesi atau jumlah kunjungan sebagai metrik kemenangan sendiri. Engagement yang dicari adalah menulis, berdiskusi, menerima respons, lalu kembali secara sukarela.

## Keputusan dan batasan

- **Tidak disarankan sekarang:** level baru, poin tambahan, streak wajib, rekomendasi AI, hadiah/kompetisi berbatas waktu, atau motion dekoratif. Ini memperbesar scope tanpa bukti bahwa friksi berasal dari kekurangan fitur.
- Gunakan data dan komponen yang tersedia dahulu. Belum ada kebutuhan perubahan database yang teridentifikasi untuk tahap visual; ketersediaan data respons/analytics perlu dikonfirmasi saat P0.
- Ini audit heuristik dari source lokal dan struktur DOM live, bukan usability test atau eksperimen statistik. Snapshot live tampak memakai akun/data terbatas. Rekomendasi adalah hipotesis untuk diuji, bukan klaim perubahan pasti menaikkan retensi.

## Sumber

1. Jia, Y., Liu, Y., Yu, X., & Voida, S. (2017). [Designing Leaderboards for Gamification: Perceived Differences Based on User Ranking, Application Domain, and Personality Traits](https://doi.org/10.1145/3025453.3025826). CHI 2017.
2. Li, H. et al. (2024). [The use of leaderboards in education: A systematic review of empirical evidence in higher education](https://doi.org/10.1111/jcal.13077). *Journal of Computer Assisted Learning*.
3. W3C. [Understanding Success Criterion 2.3.3: Animation from Interactions (WCAG 2.2)](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).

## Status implementasi awal

Perubahan P1 yang sudah diterapkan pada [halaman dashboard](./app/(dasbor)/dasbor/page.tsx): peringkat tidak lagi diulang pada kartu ringkasan, papan memakai label periode dan identitas posisi yang lebih jelas, jumlah kader ditampilkan untuk papan kecil, dan CTA menulis tersedia setelah daftar. Hover papan memakai transisi singkat yang menghormati `prefers-reduced-motion`. Validasi editor tidak menemukan error; uji lintas perangkat dan pengukuran engagement masih menunggu.

