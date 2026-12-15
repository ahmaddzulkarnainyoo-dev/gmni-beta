# Analisis Produk: Radar Narasi

Tanggal: 15 Desember 2026  
Tujuan: mengevaluasi cara kerja, pencarian berita, pengalaman visual, analisis data, dan kualitas laporan Radar Narasi.

## Ringkasan eksekutif

Radar sebaiknya berkembang menjadi **ruang kerja riset berita yang bisa ditelusuri**, bukan sekadar generator ringkasan AI atau visual jaringan dekoratif. Alur yang paling berguna adalah:

**topik → kandidat berita → kurasi pengguna → pembacaan sumber → pola yang dapat diuji → laporan dengan bukti dan keterbatasan.**

Fondasi produk sudah mengarah ke sini, tetapi implementasi yang terlihat belum membuat alur tersebut terasa tepercaya. Hal paling mendesak bukan menambah efek visual: pastikan pengguna bisa menemukan dan memilih berita, mengetahui persis sumber mana yang gagal dibaca, lalu mengikuti setiap simpulan kembali ke kutipan dan artikel asal.

## Yang diperiksa

- Halaman workspace Radar yang sedang dibuka dan tampilan riwayatnya.
- Komponen workspace dan hasil, endpoint discovery, cluster, dan analisis, serta scraper URL.
- Blueprint Radar yang ada di repository.
- Dokumentasi resmi Obsidian Graph View dan pengantar GDELT sebagai referensi pola eksplorasi serta mesin data berita.

Ini analisis produk/kode, bukan audit operasional production. Riwayat di layar menunjukkan empat analisis gagal, tetapi tanpa log server atau detail laporan tidak cukup bukti untuk menetapkan penyebab spesifik kegagalan tersebut.

## Kondisi saat ini dan diagnosis

### Yang sudah tersedia

- Discovery memakai Google News RSS dan mengembalikan paling banyak 10 kandidat.
- Pengguna dapat memilih sumber, menyusun preview cluster, lalu mengirim sumber ke analisis AI.
- Ada mode bedah satu artikel dan bandingkan beberapa sumber.
- Scraper memiliki pembatasan URL/redirect/ukuran dan teks minimum; laporan menyimpan status sumber.
- Hasil punya ringkasan, peta/pola, linimasa, sumber, kajian, chat, dan ekspor Markdown.
- Prinsip metodologis sudah tepat: Radar bukan pemvonis kebenaran atau niat media.

### Hambatan yang tampak

1. **Pencarian terasa seperti tidak bekerja.** Tombol “Tarik 10 berita” memang nonaktif ketika isu masih kosong. Setelah ditekan, kegagalan discovery hanya ditampilkan sebagai pesan umum. Jalur ini tergantung satu RSS Google News dan belum memberi diagnosis yang membantu bila hasil kosong, timeout, atau sumber tak bisa diakses.
2. **Discovery dan pembacaan artikel adalah dua hal berbeda.** RSS dapat menemukan judul/tautan, tetapi URL kandidat belum tentu menjadi URL penerbit yang dapat dibaca scraper. Artikel dapat memerlukan JavaScript, paywall, anti-bot, atau redirect yang tidak cocok dengan batas scraper. Ini kandidat penyebab yang perlu diperiksa; bukan akar pasti empat kegagalan yang tampak.
3. **Error hasil terlalu generik.** Workspace menampilkan “Analisis gagal diproses” pada riwayat. Halaman hasil dapat memberi kode kegagalan yang lebih spesifik, tetapi pengguna perlu masuk satu per satu untuk menemukannya; tindakan lanjut seperti mengganti satu sumber dan mencoba ulang tidak tampak di daftar.
4. **Memilih sumber masih terasa teknis.** Teks URL multi-baris berguna sebagai fallback, tetapi bukan antarmuka utama yang nyaman untuk mengkurasi artikel. Pengguna perlu melihat outlet, judul, tanggal, cuplikan, status akses, dan kontrol pilih/buang tanpa mengelola URL mentah.
5. **“Peta” belum benar-benar memetakan relasi.** Hasil perbandingan yang sekarang diberi label peta adalah cakupan pola dalam bentuk kartu/bar. Preview cluster juga ditampilkan sebagai kartu dan tabel/linimasa. Belum ada eksplorasi node sumber–tema–kutipan dengan interaksi dua arah.
6. **Kualitas cluster masih eksploratif.** Endpoint memakai kemiripan Jaccard pada token sederhana dan secara greedy membandingkan sumber berikutnya dengan kata kunci cluster yang berkembang. Ini cepat dan deterministik, namun sensitif pada urutan, parafrasa, sinonim, dan kosakata umum. Label “Narasi 1” juga belum menjelaskan inti temuannya. Peta ini layak sebagai sinyal awal, bukan klaim analisis semantik yang mantap.
7. **Laporan belum cukup seperti laporan riset.** Ringkasan/pola dan daftar URL tersedia, namun ekspor Markdown tidak menyertakan seluruh konteks metode, kutipan bukti per klaim perbandingan, status keterbacaan secara terperinci, serta pembagian tegas observasi vs interpretasi. Itu membuat laporan lebih sulit diaudit atau dipakai ulang.

### Catatan tentang tombol discovery

Pada snapshot halaman, kolom topik kosong sehingga tombol nonaktif adalah perilaku sesuai desain. Discovery bukan berarti belum diimplementasikan—kode dan endpoint-nya ada. Untuk mereproduksi masalah, masukkan isu lalu periksa respons `/api/radar/discover`, daftar kandidat, dan status URL kandidat saat preview cluster. Laporan ini tidak menyimpulkan bahwa fetch gagal pada percobaan yang belum dilakukan.

## Arah pengalaman yang disarankan

### 1. Jadikan workspace seperti meja kerja riset

Gunakan satu layar dengan tahapan yang benar-benar bermakna:

1. **Pertanyaan** — topik, wilayah/bahasa opsional, rentang waktu, serta tujuan kajian.
2. **Kandidat** — kartu berita yang dapat difilter dan dipilih. Tampilkan judul, media, waktu, cuplikan, URL penerbit, dan badge “metadata tersedia / artikel bisa dibaca / perlu cek manual”.
3. **Pemeriksaan sumber** — status tiap artikel (berhasil, paywall/akses ditolak, timeout, konten terlalu pendek), deduplikasi, dan pilihan untuk mengganti atau membuang sumber yang gagal.
4. **Temuan** — baru jalankan analisis setelah pengguna melihat cakupan sumber dan kualitas datanya. Jelaskan batas sampel sebelum analisis.

Gunakan istilah aksi yang menjanjikan hasil jelas. “Cari kandidat berita” lebih jujur daripada “Tarik 10 berita” jika jumlah hasil tidak dijamin. Pisahkan tombol discovery dari tombol “Periksa sumber” dan “Analisis”. Simpan input dan pilihan ketika berpindah tahap.

### 2. Desain visual: editorial, tenang, dan dapat diperiksa

- Pertahankan karakter hangat/serius yang sudah ada, tetapi buat satu hierarki utama: topik aktif, jumlah kandidat, tahap kerja, dan aksi berikutnya.
- Ganti URL editor sebagai kontrol utama dengan kartu sumber; letakkan editor URL manual di “Tambah URL manual”.
- Gunakan status dengan teks dan ikon, bukan warna saja; tampilkan skeleton, jumlah temuan, empty state yang memberi saran query, dan retry yang mempertahankan kata kunci.
- Di laporan, mulai dengan “Apa yang ditemukan / Apa yang belum diketahui”, jumlah artikel yang berhasil, jangkauan sumber, rentang waktu, dan metode.
- Sediakan tampilan yang bisa diganti: **Peta**, **Tabel**, **Linimasa**, dan **Bukti**. Jangan paksa semua orang memakai graf.
- Untuk graf, node besar berarti tema/aktor yang sering muncul dalam sampel—bukan pengaruh atau kebenaran. Edge perlu menjelaskan relasi yang dipakai (mis. “disebut bersama dalam artikel”), ketebalan berarti hitungan yang dapat ditelusuri, dan klik node/edge membuka artikel serta kutipan pendukung.
- Sediakan filter outlet, rentang tanggal, jenis node, dan ambang relasi, tetapi letakkan kontrol lanjutan di panel samping agar tampilan awal tetap ringan.
- Batasi jumlah node awal; pencarian, zoom, fokus node, legenda, reset, dan tabel aksesibel perlu tersedia. Pada mobile, mulai dari daftar/cluster dan buka graf sebagai tampilan alternatif, bukan graf besar yang diperkecil.

### 3. “Bisa jadi Obsidian” — ambil pola eksplorasinya, bukan bentuknya saja

Graph View Obsidian berguna karena pengguna dapat mengubah filter, warna grup, ukuran, dan kedekatan, lalu menavigasi node. Untuk Radar, adaptasinya adalah peta hubungan yang **berbasis sumber dan bukti serta dapat difilter**, bukan bola node animasi tanpa arti.

Model data yang disarankan:

- **Node:** artikel/sumber, aktor, lokasi, tema, kutipan/klaim.
- **Edge:** “menyebut”, “mengutip”, “membahas tema”, atau relasi lain yang didefinisikan eksplisit.
- **Metadata edge:** hitungan sumber, rentang waktu, bukti kutipan, dan metode ekstraksi.

Jangan gambar koneksi antara artikel hanya karena token mirip tanpa label relasi. Jika menggunakan kemiripan, tampilkan skor/kriteria sebagai koneksi eksploratif dan sediakan ambang yang jelas. Letakkan disclaimer dekat graf, bukan tersembunyi di catatan kaki.

## Cara kerja mesin pengolah data yang direkomendasikan

### A. Pengumpulan dan kurasi sumber

- Mulai dari RSS penerbit dan agregator yang jelas sumbernya; discovery harus dapat menampilkan dari provider mana setiap kandidat berasal.
- Evaluasi GDELT DOC API sebagai provider eksplorasi tambahan untuk pencarian berita multi-outlet/waktu dan metadata. GDELT lebih cocok sebagai indeks/mesin eksplorasi, bukan pengganti pembacaan artikel primer atau jaminan cakupan media lokal.
- Pertimbangkan Media Cloud untuk eksplorasi korpus/isu dan koleksi media, setelah mengecek coverage Indonesia, syarat API, dan batas penggunaannya. Jangan menjanjikan cakupan sebelum uji sampel nyata.
- Pertahankan URL manual dan RSS penerbit sebagai fallback. Discovery provider harus dapat ditukar tanpa mengubah alur kurasi.
- Normalisasi canonical URL, simpan URL kandidat dan URL final sesudah redirect, tanggal pengambilan, provider, serta alasan deduplikasi.
- Dedup dengan URL canonical lebih dulu, lalu fingerprint judul/teks; jangan menghapus dua artikel berbeda hanya karena judul mirip.

### B. Ingest dan kualitas data

Untuk setiap sumber simpan metadata, cuplikan, teks bersih bila diizinkan, status akses, timestamp fetch, bahasa, outlet, dan alasan kegagalan. Tandai konten tipis/hasil ekstraksi rendah dan jangan lanjutkan ke AI seolah sumber utuh. Terapkan cache dan batas waktu yang terlihat.

Setelah pengumpulan, hitung metrik yang deterministik dan dapat diulang: jumlah sumber berhasil, sebaran waktu/outlet, duplikat, missing metadata, entity/tema hasil ekstraksi, dan frekuensi istilah. AI digunakan untuk merangkum atau mengajukan interpretasi terhadap data tersebut, bukan mengarang metadata atau koneksi.

### C. Analisis dan bukti

Representasikan hasil sebagai klaim kecil dengan `sourceId`, kutipan tepat, jenis temuan, konteks, tingkat dukungan, alternatif pembacaan, dan pertanyaan verifikasi. Pisahkan:

- **Observasi:** apa yang benar-benar terlihat di teks/data (mis. aktor disebut, istilah berulang, publikasi dalam rentang waktu tertentu).
- **Interpretasi:** kemungkinan arti/pembingkaian, beserta alternatif.
- **Keterbatasan:** apa yang tidak dibaca, apa yang tak diketahui, bias pemilihan sampel.

Gunakan graf/cluster sebagai peta eksplorasi ke bukti, bukan ringkasan final. Hasil harus tetap bisa dibaca sebagai daftar jika visual gagal atau tidak cocok bagi pengguna.

### D. Laporan dan ekspor

Struktur laporan yang disarankan:

1. Judul pertanyaan, tanggal, pembuat, provider/metode, dan ringkasan eksekutif.
2. Ruang lingkup: query, rentang waktu, sumber ditemukan/dipilih/berhasil, kriteria seleksi.
3. Temuan utama (maksimal beberapa klaim), setiap klaim membuka bukti kutipan, judul/media/tanggal/URL.
4. Peta pola dengan definisi metode, angka cakupan, filter, dan tautan dari elemen graf ke sumber.
5. Perbedaan penekanan antarartikel dan timeline publikasi.
6. Hal yang belum terjawab dan langkah verifikasi berikutnya.
7. Keterbatasan sampel dan disclaimer bahwa ini bukan verifikasi kebenaran atau deteksi niat/koordinasi.
8. Lampiran daftar sumber lengkap dengan status akses dan tanggal pengambilan.

Ekspor Markdown sudah ada; tingkatkan isi snapshot-nya. PDF dapat menjadi fase berikutnya bila ada kebutuhan berbagi/arsip, bukan prioritas sebelum bukti dan status sumber konsisten.

## Prioritas implementasi

### P0 — Pulihkan kepercayaan pada jalur kerja

- Tambah status discovery dan error terpisah: tidak ada hasil, provider gagal, URL kandidat gagal dibaca, konten terlalu pendek, dan analisis AI gagal.
- Buat daftar kandidat berupa kartu terkurasi dengan pilih/hapus, filter sederhana, dan aksi retry.
- Sebelum analisis, tunjukkan sumber mana yang benar-benar berhasil dibaca dan minta pengguna mengganti sumber gagal bila jumlah layak tidak cukup.
- Dari riwayat, beri ringkasan penyebab dan aksi “buka sumber bermasalah”; jangan hanya menampilkan status Gagal.
- Catat telemetry tanpa isi artikel sensitif: provider, durasi, status HTTP/kode error yang aman, serta tahap pipeline.

### P1 — Jadikan analisis mudah dibaca dan dapat diaudit

- Perbaiki struktur klaim → kutipan → sumber dan ekspor laporan.
- Definisikan arti setiap pola/cluster dan tampilkan metode/ambang serta jumlah sumber.
- Perbaiki proses entity/tema dan cluster dengan evaluasi sampel berlabel sebelum mengganti algoritme; bandingkan hasil terhadap heuristik yang ada.
- Tambahkan tampilan tabel bukti yang setara dengan peta.

### P2 — Eksplorasi graf dan sumber yang lebih luas

- Uji GDELT, feed penerbit, serta opsi indeks lain dengan daftar query representatif Indonesia.
- Buat graf interaktif berbasis relasi berlabel, filter, detail bukti, dan fallback tabel/list.
- Ukur kualitas temu kembali, keberhasilan ekstraksi, variasi sumber, latensi, dan agreement clustering sebelum memperluas batas pengguna.

## Rencana evaluasi sebelum mengubah desain

1. Buat set uji 20–30 isu Indonesia yang mencakup isu lokal/nasional, beberapa rentang waktu, dan ejaan/variasi query.
2. Untuk tiap query catat kandidat relevan, variasi outlet, duplikat, canonical URL, dan tingkat keberhasilan pembacaan artikel.
3. Catat alasan kegagalan riwayat production (setelah memeriksa log dan kode error): discovery, scrape, ekstraksi, API key/model, respons AI, atau database.
4. Minta 5–7 pengguna menyelesaikan tugas “temukan beberapa berita, pilih sumber, jelaskan beda penekanan, tunjukkan buktinya”. Ukur waktu, titik bingung, keberhasilan, dan kepercayaan terhadap sumber.
5. Bandingkan peta graf dengan tabel sumber pada layar ponsel dan desktop; pastikan pengguna paham apa arti node, garis, ukuran, serta batas klaim.

## Referensi

- Obsidian Help, **Graph view** — pola navigasi graf, filter, grup, dan kontrol tampilan: https://obsidian.md/help/plugins/graph
- GDELT Project — deskripsi dataset berita, Global Knowledge Graph, alat eksplorasi dan data terbuka: https://www.gdeltproject.org/ dan https://www.gdeltproject.org/data.html
- GDELT DOC API — titik awal untuk menguji pencarian artikel dan parameter waktu/bahasa: https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/
- Media Cloud — platform riset media dan eksplorasi koleksi: https://mediacloud.org/
- Blueprint internal Radar, kontrak discovery, cluster, hasil, keamanan, serta roadmap: [blueprint-radar-narasi.md](./blueprint-radar-narasi.md)

Referensi eksternal dipakai sebagai pola dan kandidat teknis, bukan bukti bahwa layanan tersebut sudah diuji untuk cakupan berita Indonesia atau cocok langsung untuk production.

## Kesimpulan

Prioritas yang paling berpengaruh adalah **membuat berita berhasil ditemukan, dipastikan bisa dibaca, dan temuan dapat ditelusuri ke bukti**. Sesudah itu, visual jaringan dapat memberi pengalaman “seperti Obsidian” yang relevan: bukan sekadar bulatan, tetapi peta eksplorasi yang bisa difilter dan menjelaskan tiap hubungan. Keindahan visual akan terasa meyakinkan bila status data, metode, dan keterbatasannya terlihat jelas.

### Tidak dilakukan / risiko

Tidak mengubah kode, menguji API discovery secara live dengan query, atau memeriksa log production/database; penyebab empat kegagalan yang terlihat belum terkonfirmasi. Keakuratan provider berita dan cakupan Indonesia tetap perlu dibuktikan lewat set uji sebelum dipilih untuk production.
