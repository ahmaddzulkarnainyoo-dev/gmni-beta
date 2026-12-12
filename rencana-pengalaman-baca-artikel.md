# Rencana Penyempurnaan Pengalaman Baca Artikel

## Tujuan

Membuat membaca artikel di info Marhaen terasa tenang, berkelas, mudah dipahami, dan fokus pada tulisan. Identitas merah GMNI, hitam, dan kertas tetap dipertahankan; yang diperbaiki adalah hirarki, konsistensi, kendali pembaca, dan kualitas feedback.

Dokumen ini adalah hasil audit dan arah desain, bukan persetujuan untuk langsung mengubah UI. Prioritas disusun agar masalah yang paling terasa diselesaikan sebelum menambah fitur baru.

## Ringkasan audit halaman saat ini

Halaman live yang ditinjau: [Legenda Sysypus](https://gmni-beta.vercel.app/artikel/draf-cmu0vvizn0001l804eiu9eor0-1796978438128).

- Aksi apresiasi memakai kata **“Beri tepuk tangan”** dan emoji 👏. Secara visual dan nada terasa generik/kurang editorial; pola klik berulang juga berisiko terbaca seperti mengejar angka, bukan respons bermakna.
- Berbagi terpecah menjadi **Bagikan**, **Buat kartu**, dan **Pilihan berbagi**. Pengunjung harus menebak perbedaan sebelum memilih. Ini seharusnya satu pintu masuk yang membuka pilihan dengan bahasa yang jelas.
- Pengaturan baca berada di dalam area pengalaman baca, tetapi mode gelap secara teknis membungkus reader shell, bukan seluruh situs. Secara konsep sebaiknya disebut **tema bacaan** agar ekspektasi tidak menjadi “seluruh halaman ikut gelap”; penerapannya tetap perlu mencakup toolbar/audio/progres/konten dengan kontras yang satu sistem.
- Kontrol tampilan cukup banyak (ukuran, serif/sans, jarak, tema, reset) tetapi tersembunyi di disclosure “Atur tampilan bacaan” dan tidak memberi ringkasan keadaan aktif.
- Progres baca dan audio adalah fitur berguna, namun tampil sebagai beberapa blok alat. Belum ada hirarki yang membedakan kontrol utama dari alat opsional.
- Skeleton artikel sudah memberi bentuk konten dan metadata, namun banyak garis placeholder seragam dan tanpa identitas editorial; loading bisa terasa lebih disengaja dengan shimmer yang halus, transisi masuk konten, serta layout yang benar-benar mencerminkan halaman tujuan.
- Isi artikel berpotensi mempunyai heading yang minim/tidak ada. Untuk esai panjang, orientasi, ritme tipografi, kutipan, gambar/caption, dan akhir artikel penting agar halaman tidak terasa seperti satu kolom teks panjang.

## Prinsip pengalaman yang dituju

1. **Tulisan adalah panggung utama.** Lebar kolom, ukuran huruf, kontras, panjang baris dan jarak paragraf lebih penting daripada dekorasi.
2. **Satu aksi, satu tempat.** Tiap aksi punya satu pintu masuk yang mudah ditemukan; opsi lanjutan muncul setelah intent pembaca jelas.
3. **Pembaca mengendalikan, UI tidak mengganggu.** Preferensi dapat ditemukan, dipahami, diingat, dan dikembalikan ke default.
4. **Bahasa manusia, bukan mekanik engagement.** Apresiasi mengundang respons tanpa terasa seperti tombol gamifikasi.
5. **Motion menjelaskan perubahan.** Animasi singkat, lembut, konsisten, dan tidak menunda teks. Hormati `prefers-reduced-motion`.
6. **Mobile-first dan aksesibel.** Target sentuh nyaman, fokus keyboard terlihat, label screen reader bermakna, kontras memadai, serta posisi sticky tidak menutup isi.

## Analisis universal: siapa yang membaca dan apa yang mereka butuhkan

“Nyaman untuk semua” bukan satu mode atau satu ukuran font. Desain perlu memberi pilihan tanpa menganggap setiap orang membaca dengan cara yang sama. Skenario yang patut dilayani:

| Kebutuhan pembaca | Dukungan pengalaman yang perlu ada |
| --- | --- |
| Ingin membaca cepat / mencari satu fakta | Judul dan dek informatif, tanggal dan konteks jelas, subjudul bermakna, paragraf tidak terlalu padat, tautan internal/daftar isi hanya jika membantu. |
| Ingin membaca esai panjang secara mendalam | Kolom terukur, tipografi dan spasi stabil, hierarki bagian, kutipan/media tidak memutus ritme, progres yang tidak mengganggu, simpan untuk nanti. |
| Membaca lewat ponsel atau layar sempit | Satu kolom, tanpa scroll horizontal, gambar responsif, kontrol mudah dijangkau, toolbar tidak menutup isi, performa baik pada jaringan/perangkat terbatas. |
| Penglihatan rendah, sensitif kontras, atau silau | Zoom browser tetap berfungsi, ukuran huruf fleksibel, kontras teks/kontrol memadai, warna bukan satu-satunya penanda state, tema tidak menyilaukan. |
| Menggunakan keyboard, pembaca layar, switch, atau voice control | Urutan heading semantik, skip link, tombol berlabel jelas, fokus terlihat dan tidak tertutup, state diumumkan, dialog punya manajemen fokus, tidak ada aksi yang hanya hover. |
| Disleksia, kesulitan fokus/kognitif, atau pembaca non-native | Bahasa langsung dan tidak bertele-tele, paragraf dan kalimat terstruktur, istilah penting dijelaskan, animasi/dekorasi minim, kontrol mudah diprediksi. Jangan memaksakan font khusus sebagai “obat”; sediakan pilihan secara opsional. |
| Mendengarkan saat tidak bisa melihat layar | Audio dapat mulai/jeda/lanjut/berhenti, kecepatan dan suara jelas, posisi bacaan diketahui, tetap tersedia transkrip/teks penuh, kontrol tidak memblokir halaman. |
| Membaca dalam kondisi cahaya/perhatian berbeda | Pilihan tema terang/krem/gelap, state tersimpan, kontras tetap terjaga, gangguan dan promosi tidak menyela teks. |

Prinsipnya: dukung zoom dan preferensi sistem/browser terlebih dahulu; kontrol tambahan situs harus melengkapi, bukan merusak, kemampuan bawaan tersebut. Hindari klaim “aksesibel” hanya karena ada mode gelap atau tombol pembesar teks.

## Cakupan audit menyeluruh

Penyempurnaan bukan hanya tampilan paragraf. Periksa seluruh perjalanan baca berikut:

1. **Sebelum membaca:** apakah judul/dek memberi ekspektasi akurat; apakah terlihat siapa penulisnya, kapan diterbitkan/diperbarui, rubriknya, dan estimasi durasi? Untuk berita, tambahkan konteks sumber/atribusi dan pembaruan secara transparan.
2. **Mulai membaca:** apakah halaman cepat menampilkan judul dan isi tanpa skeleton lama, flash tema, font swap yang menggeser layout, atau gambar yang mendorong isi ke bawah?
3. **Memahami struktur:** apakah heading benar secara semantik dan menjelaskan bagian, paragraf tidak menjadi dinding teks, istilah/kutipan/sumber dapat dibedakan, dan tautan punya label yang menjelaskan tujuan?
4. **Menyesuaikan bacaan:** apakah tema, ukuran, jenis huruf dan jarak dapat ditemukan, state aktif jelas, perubahan tidak merusak layout, preferensi konsisten, reset mudah?
5. **Membaca di perangkat/kondisi berbeda:** uji ponsel kecil, orientasi landscape, zoom tinggi, cahaya terang, jaringan lambat dan perangkat dengan performa rendah; jangan hanya inspeksi desktop ideal.
6. **Menggunakan media:** gambar informatif punya alt text dan caption/kredit, dekoratif tidak membebani screen reader, video/audio punya caption/transkrip bila diperlukan, embed eksternal tidak menghalangi isi.
7. **Mengambil tindakan:** simpan, apresiasi, salin tautan dan share memberi feedback yang jelas, tanpa memaksa login sebelum konteks aksinya diketahui atau memunculkan dialog yang mengejutkan.
8. **Selesai membaca:** ada penutup yang terasa tuntas, identitas/konteks penulis, bacaan lanjut yang relevan, serta komentar yang jelas aturan dan konteksnya; hindari rekomendasi yang memutus bacaan terlalu dini.
9. **Kepercayaan dan keselamatan:** bedakan berita, opini, advertorial/sponsor; tampilkan koreksi/pembaruan dan atribusi; jangan memakai angka tayangan/reaksi sebagai bukti kebenaran atau popularitas tanpa konteks.

Kualitas pengalaman juga bergantung pada kualitas naskah dan metadata. Desain dapat membantu scannability, tetapi tidak bisa menggantikan judul yang akurat, lead yang jelas, sumber yang transparan, alt text yang relevan, atau penyuntingan paragraf yang baik. Buat pedoman editorial ringan untuk penulis/redaksi sebagai bagian dari proyek ini.

## Susunan halaman yang disarankan

1. **Header portal yang tenang** — identitas, pencarian dan navigasi tetap tersedia tetapi tidak bersaing dengan judul.
2. **Breadcrumb/kategori** — satu penanda rubrik dan jalur kembali.
3. **Judul dan dek** — judul editorial, ringkasan, penulis, tanggal, durasi baca; rapikan jarak dan batasi lebar judul agar enak dipindai.
4. **Hero artikel** — gambar dengan rasio dan caption/kredit yang konsisten bila tersedia; jangan membuat ruang kosong bila tidak ada gambar.
5. **Toolbar aksi ringkas** — apresiasi, simpan, satu tombol “Bagikan”. Batasi separator dan bingkai dekoratif.
6. **Kontrol baca** — satu tombol/ikon “Tampilan baca” membuka panel kecil berisi tema, ukuran, jenis huruf dan jarak. Tampilkan status tema aktif dan opsi reset secara jelas.
7. **Kolom isi** — ukuran sekitar 65–75 karakter per baris, hirarki heading tegas, jeda paragraf nyaman, quote/list/media konsisten. Batasi dekorasi di dalam kolom.
8. **Progres baca** — progress tipis di tepi viewport, cukup sebagai orientasi; tanpa label yang terus bergerak/berubah.
9. **Penutup artikel** — penanda selesai, apresiasi/simpan/share yang tidak mengulang terlalu banyak, penulis dan bacaan terkait.
10. **Komentar dan bacaan terkait** — muncul setelah pembaca menuntaskan konteks tulisan; komentar jangan terasa menyela sebelum tulisan selesai.

Pada ponsel, toolbar boleh menjadi bar aksi ringkas/sticky hanya jika tidak menutupi teks dan menghormati safe area. Kontrol audio yang sedang berjalan harus punya player persisten dengan jeda/lanjut dan tutup yang jelas.

## Keputusan desain yang direkomendasikan

### 1. Ganti “tepuk tangan” dengan apresiasi yang lebih bermakna

Rekomendasi awal: satu tombol **“Apresiasi”** dengan ikon garis yang sesuai sistem ikon portal (misalnya hati/gestur apresiasi yang tidak emoji), hitungan ringkas, dan status aktif yang jelas. Hindari banyak klik per pengguna atau animasi confetti. Feedback cukup berupa perubahan warna/ikon, satu micro-interaction kecil, dan teks aksesibel seperti “Artikel diapresiasi”.

Pertimbangkan apakah count perlu tampil selalu. Jika angka justru mengalihkan fokus, tampilkan angka dalam bentuk sekunder atau setelah interaksi. Validasi pilihan istilah dengan beberapa pembaca karena “Suka”, “Apresiasi”, dan “Dukung tulisan” memiliki nuansa berbeda.

### 2. Satukan semua cara berbagi

Ganti deretan kontrol berbagi dengan satu tombol **“Bagikan”**. Klik membuka native share sheet jika perangkat mendukung; jika tidak, buka menu/dialog dengan urutan:

1. Salin tautan (aksi paling universal, dengan konfirmasi “Tautan disalin”).
2. WhatsApp.
3. Bagikan tautan lewat aplikasi lain.
4. Buat kartu kutipan/artikel (opsional, bukan aksi setara utama).

Dialog kartu tetap dapat menyediakan preview, unduh, dan format. Jangan menaruh tombol “Bagikan” kedua yang bermakna sama sebelum pengguna memilih metode. Tutup dengan Escape/klik luar, perangkap fokus saat modal, dan kembalikan fokus ke pemicu.

### 3. Rancang ulang kontrol tampilan baca

- Gunakan label **“Tampilan baca”** (bukan “atur tampilan” yang terasa seperti pengaturan teknis).
- Panel berisi tiga kelompok ringkas: **Tema** (Terang/Krem/Gelap), **Teks** (A−/A+ dan Serif/Sans), **Jarak** (Normal/Lega).
- Tombol membuka panel dan memperlihatkan ringkasan aktif, misalnya “Krem · Serif · Sedang”. Sediakan “Kembalikan default”.
- Preferensi tersimpan lokal seperti sekarang, tetapi tampilkan perubahan secara langsung dan konsisten setelah navigasi/refresh.
- Tema gelap harus memakai token warna untuk seluruh permukaan reader: panel, progress, toolbar, kontrol, player audio, link, kutipan, tabel, garis batas dan fokus. Jangan hanya menggelapkan blok teks. Gunakan hitam arang, bukan hitam pekat; hindari putih menyilaukan.
- Evaluasi tema **krem/sepia** sebagai default alternatif yang cocok dengan identitas kertas, bukan memaksa pembaca memilih gelap.

### 4. Rapikan ritme dan komposisi isi

- Tetapkan measure konten dan line-height berdasarkan kenyamanan aktual di desktop serta ponsel.
- Naikkan keterbacaan heading dan subheading; beri jarak antar bagian yang cukup tanpa membentuk “tembok teks”.
- Kutipan panjang, daftar, gambar dan caption punya gaya editorial yang konsisten; gunakan garis/aksen merah secukupnya.
- Buat daftar isi hanya untuk tulisan panjang yang memiliki beberapa heading; jangan tampilkan navigasi kosong pada tulisan pendek.
- Hindari animasi per paragraf/per kata ketika konten dirender. Gerak teks berurutan mudah memperlambat membaca dan memicu ketidaknyamanan.
- Pertahankan zoom browser hingga 200% dan reflow setidaknya pada lebar efektif 320 CSS px; cek teks/kontrol tidak terpotong, bertumpuk, atau memerlukan scroll horizontal.
- Pastikan struktur HTML heading, link, list, blockquote dan gambar berasal dari konten yang benar; urutan visual tidak boleh berbeda jauh dari urutan baca assistive technology.
- Tetapkan pedoman penulisan artikel web: headline/dek tidak clickbait, lead menyampaikan inti, paragraf ringkas, heading menjelaskan isi, sumber/kutipan diatribusikan, tanggal update terlihat, gambar memiliki alt/caption/kredit yang sesuai.

## Arah visual dan motion

**Karakter:** editorial kontemporer, tenang, berwibawa, manusiawi. Pertahankan merah GMNI sebagai aksen, bidang putih/kertas untuk terang, charcoal hangat untuk gelap. Kurangi border hitam tebal dan bayangan offset pada kontrol baca; bahasa brutalist bisa tetap dipakai pada promosi/kartu, sementara reader memakai permukaan lebih halus.

**Loading artikel:** pertahankan skeleton yang meniru susunan konten nyata (kicker, judul 2–3 baris, byline, hero opsional, kolom paragraf). Gunakan shimmer rendah kontras atau pulse lambat, bukan kilatan cepat. Saat konten datang, crossfade/opacity 160–220ms tanpa menggeser layout dan tanpa menunda interaksi. Bila gambar belum siap, reserve aspect ratio agar isi tidak melompat.

**Saat pengaturan berubah:** transisi warna/ukuran singkat dan langsung; jangan menganimasi setiap baris atau membuat seluruh artikel bergeser drastis. Progress bar bergerak halus tetapi tidak memakai spring/bounce. Semua motion harus memiliki fallback `motion-reduce`.

**Yang dihindari:** reveal per huruf, animasi loading berputar tanpa informasi, parallax pada teks, confetti, overshoot/bounce, skeleton kontras tinggi, dan animasi panjang yang menghambat first paint.

## Roadmap prioritas

### P0 — Perbaikan rasa dan konsistensi

- Satukan UI berbagi menjadi satu tombol dan satu pilihan alur yang jelas.
- Ganti istilah/ikon tepuk tangan; sederhanakan model apresiasi dan feedback.
- Audit tema baca: seluruh komponen reader harus mengikuti token tema, termasuk audio/progres/kontrol.
- Rapikan keterbacaan dasar: lebar kolom, ukuran/line-height, spacing paragraf, kontras link/fokus.

### P1 — Hirarki dan kontrol

- Susun ulang toolbar baca agar satu aksi primer dan opsi lanjutan tidak memenuhi layar.
- Tampilkan state preferensi aktif; pastikan penyimpanan dan reset mudah dimengerti.
- Rapikan hero, metadata, aksi artikel, kolom isi dan penutup menjadi satu alur editorial.
- Buat perilaku mobile sticky/audio yang tidak menutupi konten.

### P2 — Polesan visual dan performa perseptual

- Desain skeleton yang cocok dengan layout aktual; transisi masuk konten halus dan tanpa layout shift.
- Tambahkan micro-interaction terarah untuk bookmark/apresiasi/share dan perubahan tema.
- Pastikan reduced motion, keyboard, screen reader, kontras dan area sentuh terjaga.

### P3 — Validasi dan iterasi

- Uji 5–7 pembaca dengan ragam perangkat dan kebiasaan; temukan cara mengubah tema, simpan, apresiasi dan membagikan, lalu amati tanpa memberi instruksi. Rekrut pengguna keyboard/screen reader atau kebutuhan aksesibilitas untuk sesi terpisah; jangan mensimulasikan pengalaman disabilitas sebagai pengganti partisipasi mereka.
- Uji matriks: tulisan pendek/panjang, gambar kosong/gagal, konten berisi heading/list/tabel/kutipan, komentar, audio, terang/krem/gelap, layar 320–390 px, landscape, zoom 200–400%, keyboard, screen reader, reduced motion, jaringan lambat.
- Catat task completion, waktu menemukan kontrol, pemahaman konteks artikel, keterbacaan subjektif, titik berhenti, share completion, error aksesibilitas dan layout shift. Jangan menjadikan durasi sesi atau jumlah klik/apresiasi sebagai satu-satunya ukuran sukses; durasi lebih lama tidak selalu berarti lebih nyaman.
- Lakukan audit WCAG 2.2 AA sebagai baseline dengan alat otomatis dan pemeriksaan manual; otomatisasi tidak menemukan semua masalah, sehingga uji keyboard, zoom/reflow, kontras, screen reader dan konten nyata tetap perlu.

## Referensi untuk studi pola

Referensi ini untuk mempelajari pola dan trade-off, bukan disalin mentah:

- [Medium](https://medium.com/) — fokus membaca, ukuran kolom, affordance apresiasi dan penanda progres.
- [The Guardian](https://www.theguardian.com/) — hirarki berita, dek/byline, caption/kredit dan hubungan artikel dengan konteks editorial.
- [The New York Times](https://www.nytimes.com/) — treatment headline/dek, ritme feature panjang dan penempatan aksi tanpa mengambil alih isi.
- [Substack](https://substack.com/) — pengalaman tulisan panjang yang personal, metadata penulis dan alur share/komentar.
- [Readwise Reader](https://readwise.io/read) — kontrol tema/teks dan alat membaca yang dipisahkan dari isi utama.
- [Nielsen Norman Group: Article Pages](https://www.nngroup.com/articles/article-pages/) — prinsip scanability, keterbacaan dan struktur artikel.
- [Nielsen Norman Group: Be Succinct! (Writing for the Web)](https://www.nngroup.com/articles/be-succinct-writing-for-the-web/) — struktur yang mudah dipindai dan penulisan web.
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/) — kontras, fokus, target interaksi, resize teks, reflow dan aksesibilitas.
- [W3C WAI: Understanding Reflow](https://www.w3.org/WAI/WCAG21/Understanding/reflow) — memastikan konten tetap berfungsi pada viewport sempit/zoom besar dan konten sticky tidak menghalangi.
- [MDN: prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/%40media/prefers-reduced-motion) — menghormati preferensi sistem untuk mengurangi gerakan.
- [MDN: Using media queries for accessibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Media_queries/Using_for_accessibility) — preferensi gerak/kontras dan adaptasi CSS.

Saat membandingkan, dokumentasikan: lebar kolom desktop/mobile, skala judul/body, kontras dark mode, posisi toolbar, bagaimana share dibuka, state setelah aksi, dan apa yang terjadi dengan reduced motion. Hindari menilai hanya dari screenshot; coba alur interaksinya.

## Kriteria “terasa selesai”

- Pembaca dapat memahami tombol utama dan cara berbagi tanpa menebak.
- Mode tema berlaku konsisten ke seluruh reader dan tidak membuat elemen hilang/kontras rendah.
- Teks nyaman dibaca untuk sesi panjang di desktop maupun ponsel; perubahan ukuran tidak merusak layout.
- Pembaca dapat memperbesar teks, memakai zoom/reflow, navigasi keyboard, dan memahami urutan struktur melalui assistive technology tanpa kehilangan fungsi.
- Konteks editorial—penulis, waktu publikasi/pembaruan, sumber/kredit dan tipe konten—jelas sehingga kenyamanan baca tidak mengorbankan kepercayaan.
- Loading terasa responsif, tidak menyebabkan lompatan konten, dan animasi tidak mendahului tulisan.
- Aksi bisa dipakai dengan keyboard/screen reader dan menghormati pengaturan reduced motion.
- Preferensi pembaca tersimpan, terlihat, dan mudah dikembalikan.
