# Rencana Penyempurnaan Metadata Artikel

## Status

Disetujui dan diterapkan pada halaman detail artikel.

## Fokus

Merapikan blok identitas penulis dan metadata di bagian atas artikel—nama penulis, tanggal terbit/perbarui, estimasi baca, dan tayangan—agar terasa lebih editorial, nyaman dipindai, dan premium tanpa mengubah isi artikel, fitur baca, maupun struktur situs lainnya.

## Temuan pada halaman contoh

Pada halaman artikel yang ditinjau, nama penulis, tanggal, durasi baca, dan tayangan tampil berderet sebagai teks kecil bergaya monospace/uppercase. Keempat informasi jadi terasa setara, padahal identitas penulis dan waktu terbit lebih penting daripada angka tayangan. Nama penulis juga tampil kapital penuh sehingga berkesan seperti label teknis, bukan byline editorial. Tanggal belum dibedakan dari tanggal pembaruan.

## Arah visual

1. **Jadikan penulis titik fokus byline.** Tampilkan avatar/foto jika profil memang menyediakannya; jika tidak, gunakan inisial sederhana. Nama memakai kapitalisasi normal, bobot medium/semibold, dan tetap menjadi tautan profil. Jangan membuat avatar atau jabatan baru dari data yang tidak tersedia.
2. **Pisahkan identitas dari detail penerbitan.** Susun byline sebagai satu baris/kelompok yang mudah dibaca: identitas penulis di atas atau kiri; tanggal terbit dan estimasi baca sebagai informasi sekunder di bawah/samping dengan pemisah halus dan ikon seperlunya.
3. **Tampilkan tanggal secara natural.** Gunakan format lokal yang mudah dibaca, misalnya “Terbit 13 Desember 2026”. Bila ada tanggal pembaruan yang nyata dan berbeda, tambahkan “Diperbarui …”; jangan menampilkan label pembaruan jika datanya tidak tersedia.
4. **Turunkan prioritas tayangan.** Pindahkan angka tayangan ke area aksi/informasi sekunder atau tampilkan lebih halus. Jangan biarkan angka itu bersaing dengan nama penulis dan tanggal.
5. **Jaga konsistensi dan ketahanan konten.** Pertahankan keadaan nama disamarkan, nama panjang, metadata kosong, dan profil tanpa foto. Di layar kecil, kelompokkan ulang menjadi vertikal tanpa overflow atau target sentuh yang sempit.
6. **Kemewahan lewat detail, bukan ornamen.** Gunakan ruang putih yang terukur, alignment rapi, garis/pemisah tipis, warna sekunder hangat, dan tipografi yang mengikuti sistem situs. Hindari kartu tebal, badge berlebihan, emoji, serta ikon dekoratif.

## Cakupan implementasi setelah disetujui

- Blok metadata artikel pada halaman detail.
- Style responsif blok byline/metadata dan state fokus/hover tautan penulis.
- Pemeriksaan variasi data: foto tersedia/tidak, nama panjang, penulis disamarkan, tanggal pembaruan ada/tidak, serta tayangan bernilai besar.
- Pastikan elemen waktu tetap semantik (`time` dengan `dateTime`) dan tautan profil tetap dapat diakses keyboard.

## Di luar cakupan

- Redesign judul, dek, gambar hero, isi artikel, toolbar, komentar, kartu artikel terkait, atau header portal.
- Perubahan skema database/CMS untuk menambah metadata baru. Jika cap tanggal pembaruan belum ada, usulan ini tidak akan mengarang nilainya; kebutuhan data baru dibahas terpisah.
- Perubahan pada halaman artikel lain selain penyesuaian yang memang diperlukan untuk menjaga konsistensi komponen bersama.

## Kriteria berhasil

- Mata langsung menemukan siapa penulisnya dan kapan artikel diterbitkan.
- Durasi baca terbaca sebagai bantuan, sementara tayangan tidak mendominasi.
- Nama normal (bukan uppercase paksa), tanggal lengkap dan konsisten, serta label “Diperbarui” hanya muncul bila didukung data.
- Layout tetap rapi pada desktop dan ponsel, termasuk kasus nama panjang, anonimitas, dan foto yang tidak tersedia.
- Identitas visual info Marhaen tetap terasa; perubahan tampak lebih rapi dan berkelas tanpa menambah keramaian.

## Titik keputusan untuk persetujuan

Setelah arah ini disetujui, implementasi dapat dimulai pada blok metadata artikel dengan data yang sudah ada. Pilihan yang paling berpengaruh adalah apakah tayangan tetap ditampilkan di bagian atas artikel dalam gaya sekunder, atau dipindahkan keluar dari byline.

## Catatan implementasi

- Byline kini memakai foto profil dan tautan profil saat penulis asli memiliki foto; selain itu tampil inisial. Foto tidak ditampilkan untuk nama samaran maupun redaksi.
- Tanggal terbit memakai label eksplisit **Terbit**, sementara durasi baca dan tayangan berada di baris sekunder.
- Tanggal pembaruan tidak ditampilkan: `updatedAt` artikel ikut berubah saat hitungan tayangan diperbarui, sehingga bukan sumber yang dapat dipercaya untuk menyatakan artikel disunting.
- Implementasi berada di [app/(publik)/artikel/[slug]/page.tsx](./app/(publik)/artikel/[slug]/page.tsx). Diagnostik editor pada file tersebut tidak menemukan error.
