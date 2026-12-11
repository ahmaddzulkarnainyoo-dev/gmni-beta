# Plan Pengembangan UI/UX Beranda info Marhaen

## Ringkasan temuan

Beranda sudah punya fondasi identitas yang kuat: palet merah GMNI, nuansa editorial serif, hero dengan CTA, edisi terbaru, apresiasi pembaca, rubrik Marhaenisme, dan peta kanal. Struktur implementasinya ada di `app/(publik)/page.tsx`.

Yang paling menghambat saat ini:

1. **Hierarki konten belum sepenuhnya editorial.** (Sudah ditangani pada perubahan pertama.) Berita terbaru sekarang menampilkan satu lead story dan rail berita lanjutan.
2. **Foto artikel gagal/tidak tersedia pada item yang ditampilkan.** Placeholder “Gambar tidak tersedia” sebelumnya muncul di sejumlah kartu, sehingga grid kehilangan daya tarik visual dan terlihat repetitif. Penyebab per artikel (URL kosong atau gagal dimuat) perlu dipastikan lewat CMS/data.
3. **Ticker “Terbaru” mengulang headline.** Pengulangan diperlukan untuk loop animasi, tetapi secara semantik dan persepsi dapat dianggap sebagai artikel ganda; navigasi screen reader juga bisa menjadi panjang.
4. **Beranda panjang dan semua bagian punya bobot relatif serupa.** “Paling Diapresiasi”, promosi Marhaenisme, kanal, dan berita terbaru berkompetisi. Urutan belum jelas membedakan aktualitas, pilihan redaksi, dan konten komunitas.
5. **Gerakan belum menjadi alat orientasi.** Perlu animasi yang memberi umpan balik (hover/focus, masuk viewport, ticker yang bisa dihentikan), bukan motion dekoratif yang mengganggu baca.

## Prinsip rancangan

- Pertahankan merah GMNI, kertas kusam, hitam, tipografi serif/sans yang sudah ada; hindari mengubah portal menjadi tampilan SaaS atau menambah ornamen tanpa tujuan.
- Dahulukan berita, keterbacaan, kepercayaan editorial, dan aksesibilitas; motion harus ringan, singkat, serta menghormati `prefers-reduced-motion`.
- Bedakan visual **pilihan redaksi**, **terbaru**, **opini**, dan **paling diapresiasi** dengan label/metadata, bukan hanya warna.
- Mobile-first: headline, pencarian, kanal dan aksi utama mudah ditemukan tanpa scroll berlebihan.

## Plan bertahap

### P0 — Fondasi dan masalah kepercayaan visual

- [x] Ganti placeholder “Gambar tidak tersedia” dengan fallback editorial bermerek untuk URL kosong maupun gambar gagal dimuat.
- [ ] Audit sumber gambar artikel di CMS/data; tetapkan rasio konsisten (16:9 untuk lead, 4:3/3:2 untuk kartu), `object-position`, ukuran responsif, dan pastikan liputan yang layak memiliki gambar utama.
- Validasi bahwa gambar utama benar-benar dimuat dan punya alt text yang sesuai; kartu tanpa foto tetap harus punya layout rapi.
- Pisahkan data item unik pada ticker dari elemen visual yang menduplikasi loop. Sembunyikan salinan dekoratif dari assistive technology, jeda saat hover/focus, hormati reduced motion, dan jangan mengandalkan marquee sebagai satu-satunya cara menemukan berita.
- Rapikan hirarki metadata: kategori, tanggal relatif/format tanggal, penulis; kurangi pengulangan byline jika ruang sempit.

### P1 — Susun ulang above-the-fold

- Pertahankan tagline, tetapi padatkan tinggi hero dan geser logo/Trisila menjadi aksen editorial yang tidak menyaingi berita.
- Jadikan berita terbaru teratas sebagai **lead story** setelah hero: foto lebar, kategori/kicker, headline, dek singkat, tanggal/penulis, dan CTA “Baca laporan”.
- Di desktop, gunakan komposisi editorial 7/5 atau 8/4: lead story dominan di kiri, rail “Terbaru” berisi 3–5 headline ringkas di kanan. Di mobile, urutannya lead lalu daftar terbaru.
- Pertahankan CTA “Mulai membaca” dan “Pelajari Marhaenisme”, tetapi satu CTA primer yang lebih menonjol; CTA sekunder sebagai tautan.
- Tampilkan kanal utama sebagai bar kategori yang mudah dipindai (Berita, Opini, Kaderisasi, Tokoh, Marhaenisme); di mobile jadikan scroll horizontal dengan affordance/gradient tepi atau menu, bukan grid tinggi.

### P2 — Alur konten dan ritme halaman

Urutan yang disarankan:

1. Header + pencarian + kanal.
2. Hero ringkas/tagline.
3. Lead story + rail berita terbaru.
4. Pilihan redaksi atau liputan penting (jika ada kurasi; jangan membuat label editorial otomatis tanpa proses redaksi).
5. Opini/kaderisasi dengan kartu bentuk lebih ringkas.
6. Marhaenisme sebagai feature band yang khas, bukan banner promosi yang memutus alur.
7. Paling diapresiasi (lebih kecil atau tab/rail agar tidak mengulang kartu terbaru).
8. Peta kanal ringkas dan footer.

- Kurangi duplikasi artikel yang muncul di “Terbaru” dan “Paling Diapresiasi”; jika item sama, beri konteks berbeda atau tampilkan modul populer sebagai daftar judul/peringkat.
- Sisipkan pemisah editorial yang konsisten (garis Trisila, label mono, whitespace) untuk membentuk ritme antar-kanal.
- Tambahkan indikator “baru” hanya bila data waktunya memenuhi aturan; jangan memakai warna merah untuk semua metadata.

### P3 — Posisi dan responsivitas

- Desktop: kontainer sekitar 1120–1200 px, teks isi maksimum 60–70 karakter per baris; grid 12 kolom dengan gutter konsisten.
- Tablet: lead dan rail bertumpuk lebih awal saat headline mulai sempit; pertahankan foto sebagai elemen utama.
- Mobile: headline lead sekitar 30–36 px, CTA minimal 44 px tinggi, kontrol tidak terlalu rapat; menu dan pencarian tidak mengambil tinggi berlebihan.
- Sticky header boleh diuji setelah scroll: saat turun dipadatkan, saat naik tampil penuh; jangan menutup anchor/fokus keyboard dan jangan membuat ticker serta header sama-sama mengambil terlalu banyak ruang.
- Pastikan area klik seluruh kartu/tautan jelas, tetapi tombol apresiasi (bila ada) tidak bertumpuk sebagai nested interactive control.

### P4 — Motion yang bermakna

- Hero: fade/translate kecil sekali saat halaman pertama kali tampil (sekitar 180–260 ms); hindari animasi teks berulang atau parallax.
- Kartu: perubahan border/warna dan gambar zoom sangat ringan saat hover; state keyboard `focus-visible` setara dengan hover.
- Modul saat scroll: reveal opacity/translate 6–10 px, sekali saja, dengan fallback konten tetap langsung terlihat bila JS mati.
- Ticker: laju lambat, jeda saat hover/focus, tombol jeda bila kontennya bergerak otomatis lebih dari 5 detik, serta nonaktifkan animasi untuk reduced motion.
- Perpindahan halaman: gunakan transisi pendek dan tidak menggeser layout; jangan menunda interaksi atau menghalangi back/forward.

## Referensi dan penerapan

- [The Guardian — International](https://www.theguardian.com/international): referensi hierarki newsroom, lead story yang dominan, label kanal, rail/headline lanjutan, serta modul “Most/Deeply read”. Adaptasi struktur editorialnya, bukan kepadatan/branding penuh.
- [info Marhaen — beranda live](https://gmni-beta.vercel.app/): acuan kondisi saat ini; sudah memiliki ticker, pencarian, hero, grid terbaru, apresiasi, feature Marhaenisme, peta kanal.
- Prinsip aksesibilitas gerak: [WCAG 2.2 — Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) dan media query `prefers-reduced-motion` untuk memberikan pengalaman yang tidak bergantung pada animasi.

## Prioritas, dampak, dan ukuran keberhasilan

| Prioritas | Fokus | Dampak yang diharapkan | Indikator |
|---|---|---|---|
| P0 | Perbaiki gambar, duplikasi ticker, metadata | Kepercayaan dan kualitas persepsi | Foto utama tersedia; tidak ada item ticker yang terbaca ganda; status gambar/fallback terpantau |
| P1 | Lead story + rail terbaru + kanal | Pengunjung segera menemukan berita penting | Klik lead/berita terbaru; waktu menuju klik pertama; scroll depth ke berita |
| P2 | Urutan/ritme dan kurangi pengulangan | Halaman lebih mudah dipindai | CTR per modul; klik kanal; exit rate/scroll depth |
| P3 | Responsive/sticky/navigation | Navigasi lebih nyaman di ponsel | Task success di mobile; menu/search usage; layout shift |
| P4 | Motion dan aksesibilitas | Interaksi terasa hidup tanpa mengganggu | Audit keyboard/reduced motion; tidak ada motion-induced layout shift |

## Langkah eksekusi berikutnya

1. Audit inventory gambar dan isi sampul dari CMS untuk artikel yang layak diberi foto; fallback UI sudah dibenahi.
2. Buat wireframe low-fi desktop dan mobile untuk P1/P2, dengan konten yang sama seperti data sekarang.
3. Review wireframe terhadap skenario: pembaca baru, pembaca yang mencari opini, pembaca kembali mencari berita terbaru, dan pengguna keyboard/screen reader.
4. Implementasikan P0 terlebih dahulu, lalu P1; evaluasi metrik sebelum meneruskan P2–P4.
5. Uji pada lebar 360 px, 768 px, 1280 px; cek fokus, reduced motion, alt text, gambar gagal dimuat, dan judul panjang.

## Batasan tinjauan

Tinjauan ini menggunakan struktur DOM halaman live dan source beranda lokal. Tidak dilakukan pengukuran analytics, wawancara pengguna, atau benchmark performa; metrik di atas adalah usulan untuk validasi setelah perubahan.
