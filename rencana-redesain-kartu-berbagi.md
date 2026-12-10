# Rencana Redesain Kartu Berbagi Info Marhaen

## Tujuan

Membuat kartu artikel yang layak dibagikan di WhatsApp dan media sosial: identitas GMNI terbaca, judul tetap tegas termasuk saat panjang, serta komposisi sengaja dibedakan untuk artikel yang memiliki gambar dan yang tidak.

Rencana ini mencakup kartu PNG dari dialog berbagi. Pratinjau tautan (Open Graph) adalah keluaran terpisah dan perlu diselaraskan setelah sistem kartu disepakati.

## Diagnosis kondisi saat ini

- Kartu sudah menyediakan format Feed 4:5 dan Story 9:16 serta tema kertas, merah, dan gelap.
- Seluruh artikel menggunakan satu struktur dasar. Cover hanya ditambahkan di bagian atas, sehingga artikel tanpa gambar berisiko terasa kosong dan judul panjang tidak memperoleh ruang yang cukup.
- Ukuran judul dan batas baris relatif tetap. Akibatnya, judul panjang dapat terasa kecil atau komposisinya padat, alih-alih memakai layout yang menyesuaikan.
- Simbol pada kanvas adalah bintang generik, bukan logo resmi GMNI. Aset resmi tersedia di `public/logo.png`.
- Rendering berbasis Canvas perlu mengelola logo, font, crop gambar, pemenggalan judul, dan ekspor PNG secara konsisten.

## Prinsip desain

1. **Identitas dahulu:** logo GMNI resmi dan wordmark Info Marhaen konsisten pada semua varian. Jangan mengganti atau menggambar ulang lambang resmi dengan simbol generik.
2. **Headline adalah fokus:** judul tebal, kontras tinggi, mudah dibaca di ponsel, dan tidak dipaksa mengecil demi memasukkan seluruh teks.
3. **Dua komposisi, satu sistem:** artikel bergambar memakai komposisi visual-led; artikel tanpa gambar memakai komposisi type-led. Keduanya berbagi warna, tipografi, logo, dan gaya editorial.
4. **Konteks GMNI tanpa dekorasi berlebih:** gunakan merah, putih/kertas, hitam, garis dan bentuk geometris editorial. Ornamen tidak boleh bersaing dengan judul atau memalsukan elemen lambang.
5. **Format bukan hasil peregangan:** Feed dan Story memakai hierarki yang sama, tetapi tata letak masing-masing dirancang untuk proporsinya.

## Sistem komposisi

### A. Artikel dengan gambar — visual-led

- Gunakan foto sebagai bidang visual utama dengan crop yang sesuai rasio dan titik fokus.
- Tempatkan identitas Info Marhaen pada area yang konsisten dan tetap terbaca.
- Sediakan bidang headline yang kontras dan punya ruang cukup; jangan menaruh teks di atas foto tanpa perlindungan kontras.
- Urutan informasi: logo/wordmark, foto, label rubrik, judul, lalu penulis dan alamat situs.
- Jika rasio atau isi gambar tidak cocok, prioritaskan keterbacaan dan subjek foto; jangan memotong bagian penting hanya demi mengisi kotak.

### B. Artikel tanpa gambar — type-led

- Jangan tampilkan kotak kosong atau ruang yang seolah menunggu foto.
- Isi ruang visual dengan bidang warna, garis, atau motif geometris editorial yang konsisten.
- Beri porsi lebih besar kepada headline karena tidak perlu berbagi perhatian dengan foto.
- Letakkan label rubrik, logo/wordmark, kredit penulis, dan alamat situs secara seimbang dengan varian bergambar.
- Pastikan varian ini terasa sebagai kartu Info Marhaen, bukan template pengganti gambar.

### C. Penanganan panjang judul

| Kondisi | Perlakuan |
|---|---|
| Pendek | Ukuran headline besar dengan ruang kosong yang disengaja. |
| Menengah | Ukuran utama dipertahankan; pemenggalan baris mengikuti lebar aktual teks. |
| Panjang | Beralih ke komposisi headline panjang dengan bidang teks lebih luas/tinggi. Turunkan ukuran hanya sedikit dan jangan melewati ukuran minimum yang tetap terbaca. |
| Sangat panjang | Tampilkan bagian awal dengan pemotongan rapi dan elipsis; judul lengkap tetap ada di halaman artikel. Jangan memampatkan seluruh judul menjadi teks tipis. |

Pemenggalan dilakukan berdasarkan pengukuran lebar glyph/font, bukan hitungan karakter. Hindari kata terbelah, baris yatim yang janggal, tabrakan dengan kredit, atau teks keluar kanvas. Aturan diterapkan terpisah untuk Feed dan Story karena ruang efektif keduanya berbeda.

## Tahapan implementasi

### Tahap 1 — Kunci spesifikasi visual

- Tetapkan penggunaan logo resmi, ukuran minimum, area aman, warna, tipografi headline dan UI, serta gaya garis/bidang.
- Buat spesifikasi komposisi untuk empat kombinasi: Feed bergambar, Feed tanpa gambar, Story bergambar, Story tanpa gambar.
- Tetapkan skala dan batas judul untuk kasus pendek, menengah, panjang, serta sangat panjang.

**Hasil tahap:** spesifikasi visual dan contoh wireframe empat kombinasi tersebut.

### Tahap 2 — Siapkan aset kartu

- Gunakan aset logo resmi yang sudah tersedia; pastikan transparansi, rasio, dan keterbacaannya pada latar terang maupun gelap.
- Jika versi logo alternatif diperlukan, turunkan dari aset resmi dengan menjaga proporsi serta isi lambang.
- Pilih font yang tersedia dan dapat dimuat secara konsisten saat kartu dirender dan diekspor.

**Hasil tahap:** logo siap Canvas dan keputusan font yang tidak bergantung pada font kebetulan tersedia di perangkat.

### Tahap 3 — Refaktor renderer menjadi layout eksplisit

- Pisahkan logika pemilihan layout dari fungsi menggambar elemen.
- Tentukan varian berdasarkan keberadaan gambar, format, tema, dan panjang headline.
- Buat fungsi terpisah untuk header/logo, gambar atau bidang grafis, pengukuran/pemenggalan headline, label/kredit, dan batas aman kanvas.
- Pastikan gambar serta font siap sebelum status kartu dinyatakan siap diekspor.

**Hasil tahap:** renderer memilih komposisi yang benar, tanpa satu layout dipaksa cocok untuk semua artikel.

### Tahap 4 — Selaraskan dialog dan alur berbagi

- Tampilkan pratinjau yang sesuai dengan kombinasi format, tema, dan kondisi gambar.
- Pertahankan aksi unduh PNG serta berbagi native; status dan fallback tetap jelas jika perangkat tidak mendukung pengiriman gambar langsung.
- Pastikan pergantian opsi menggambar ulang kartu tanpa memakai hasil render lama.

### Tahap 5 — Selaraskan pratinjau tautan

- Audit metadata Open Graph artikel secara terpisah dari renderer PNG.
- Putuskan apakah pratinjau tautan memakai gambar artikel atau gambar brand fallback untuk artikel tanpa gambar.
- Jaga identitas visual agar tautan dan kartu terasa satu keluarga, tanpa menganggap keduanya harus berupa gambar yang sama.

## Kriteria penerimaan

- Logo resmi GMNI tampil jelas dan proporsional di keempat kombinasi Feed/Story dan bergambar/tanpa gambar.
- Artikel tanpa gambar memiliki komposisi penuh yang disengaja, bukan placeholder atau bidang kosong.
- Judul pendek, menengah, panjang, dan sangat panjang terbaca tebal; tidak ada teks terpotong tanpa sengaja, bertabrakan, atau melewati batas kartu.
- Judul panjang tidak dipaksa muat dengan mengecil sampai tampak tipis; headline yang terlalu panjang dipotong dengan elipsis secara rapi.
- Foto tetap terbaca, crop tidak merusak fokus utama, dan teks di atas foto memiliki kontras cukup.
- Feed dan Story terasa sebagai satu identitas, tetapi masing-masing memanfaatkan ruangnya dengan baik.
- PNG unduhan dan file yang dibagikan sama dengan pratinjau terakhir yang dipilih pengguna.
- Metadata pratinjau tautan diuji terpisah, termasuk fallback untuk artikel tanpa gambar.

## Matriks review visual

Sebelum dianggap selesai, tinjau semua kombinasi berikut pada ukuran penuh dan simulasi tampilan ponsel:

| Format | Dengan gambar | Tanpa gambar |
|---|---|---|
| Feed 4:5 | Foto landscape dan portrait; judul pendek dan panjang | Judul pendek dan sangat panjang |
| Story 9:16 | Crop vertikal; judul pendek dan panjang | Judul pendek dan sangat panjang |

Review juga mencakup aksara/diakritik Indonesia, nama penulis panjang, gambar gagal dimuat, serta tema terang dan gelap.

## Urutan prioritas

1. Benahi hierarki dan perilaku headline panjang.
2. Buat layout bergambar dan tanpa gambar sebagai dua komposisi eksplisit.
3. Ganti bintang generik dengan logo GMNI resmi.
4. Rapikan tipografi, crop, kontras, dan detail editorial.
5. Selaraskan metadata pratinjau tautan.

**Di luar cakupan tahap pertama:** membuat ulang logo, menambahkan ornamen dekoratif yang tidak terkait identitas, atau menambah banyak pilihan tema sebelum komposisi utama terbukti bekerja.

