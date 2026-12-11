# BLUEPRINT PROYEK: PORTAL BERITA & KOMUNITAS KADER GMNI

**Status dokumen:** Final v1.0
**Tipe dokumen:** Blueprint teknis & produk — ditujukan untuk dibaca oleh AI (developer agent) maupun manusia (developer, admin GMNI, kader) yang akan membangun, meneruskan, atau memelihara proyek ini.
**Cara membaca dokumen ini:** Baca berurutan dari atas ke bawah. Setiap bagian saling bergantung. Jangan mulai coding sebelum memahami Bagian 1–4 (Visi, Peran, Alur Editorial, Arsitektur Informasi).

**Panduan engagement:** Strategi, prinsip, prioritas fitur, metrik, dan aturan implementasi engagement kader dijelaskan lebih rinci di [`blueprint_engagement.md`](./blueprint_engagement.md). Setiap agen AI atau manusia yang mengerjakan fitur sosial, profil, feed, postingan, notifikasi, gamifikasi, atau ruang obrolan WAJIB membaca panduan tersebut terlebih dahulu dan menjadikannya acuan bersama blueprint ini.

---

## DAFTAR ISI

1. Ringkasan Eksekutif & Visi Produk
2. Identitas & Branding
3. Filosofi Desain Visual
4. Arsitektur Informasi (Sitemap)
5. Peran & Hak Akses (RBAC)
6. Alur Editorial (Content Workflow)
7. Skema Data (Entitas & Field)
8. Spesifikasi Modul Fitur
9. Keamanan & Privasi
10. Tech Stack & Infrastruktur
11. Rencana Fase Pembangunan (Roadmap)
12. Konten Seed Awal
13. Radar Narasi & Pola Kampanye (AI / Scraping Analyzer)
14. Lampiran

---

## 1. RINGKASAN EKSEKUTIF & VISI PRODUK

### 1.1 Apa ini?
Sebuah **portal berita digital milik Gerakan Mahasiswa Nasional Indonesia (GMNI)**, dengan sikap editorial sebagai **oposisi kritis terhadap kebijakan pemerintah**, ditulis oleh kader GMNI terverifikasi, dikurasi oleh redaksi (admin), dan dibungkus dengan **lapisan komunitas sosial internal** (profil, pesan langsung, gamifikasi) agar kader termotivasi aktif menulis dan berdiskusi.

### 1.2 Bukan sekadar situs berita
Proyek ini terdiri dari **tiga sistem yang menyatu**:
1. **News CMS** — mesin redaksi: submit, review, edit, publish artikel.
2. **Social Layer** — jaringan sosial tertutup untuk kader: profil, direct message, pencarian pengguna.
3. **Gamification Engine** — leaderboard mingguan, lencana pencapaian, "streak" aktivitas — dirancang untuk memicu candu positif (engagement) di kalangan kader muda.

### 1.3 Prinsip yang tidak boleh dilanggar siapa pun yang mengerjakan proyek ini
- **Anonimitas itu janji, bukan fitur kosmetik.** Begitu admin menandai sebuah tulisan sebagai anonim/disamarkan, sistem WAJIB memastikan tidak ada jalur (link, pencarian, leaderboard, log publik) yang bisa mengarah balik ke identitas penulis asli.
- **Admin harus bisa mengelola organisasi tanpa developer.** Semua hal yang sifatnya akan berubah dari waktu ke waktu (struktur pengurus, role, hak akses, konten halaman "Tentang") HARUS bisa diubah lewat dashboard admin — bukan lewat kode.
- **Desain tidak boleh generic/"AI slop".** Setiap elemen visual harus bisa ditelusuri akarnya ke identitas GMNI (lihat Bagian 3). Jika sebuah komponen terlihat seperti template SaaS generik, itu salah.
- **Ini situs oposisi politik** — artinya risiko serangan siber, tekanan hukum, dan kebutuhan perlindungan narasumber/penulis lebih tinggi dari situs berita kampus biasa. Keamanan bukan "nice to have", tapi prasyarat sejak hari pertama.

---

## 2. IDENTITAS & BRANDING

### 2.1 Rekomendasi nama situs
Karena nama diserahkan ke tim pembangun, berikut rekomendasi (final decision tetap di tangan GMNI):

| Nama | Alasan | Domain disarankan |
|---|---|---|
| **info Marhaen** *(rekomendasi utama)* | Langsung merujuk ke Marhaenisme, mudah diingat, terasa seperti media (mirip "Suara Merdeka", "Suara Pembaruan") | `infomarhaen.id` |
| Marhaen Pos | Format "nama + Pos" umum dipakai media, terasa jurnalistik | `marhaenpos.id` |
| Api Marhaen | Lebih militan, cocok dengan nada oposisi/perlawanan | `apimarhaen.id` |
| Garis Marhaen | Menyiratkan "garis perjuangan/haluan", cocok untuk rubrik opini/ideologi | `garismarhaen.id` |

Dokumen ini selanjutnya menyebut proyek sebagai **"Suara Marhaen"** sebagai placeholder nama — ganti secara global (find & replace) begitu nama final dipilih.

### 2.2 Domain & Hosting
- **Hosting:** Vercel (sesuai preferensi tim pembangun — cocok untuk stack Next.js, auto-scaling, CDN global bawaan).
- **Domain:** belum dibeli. Rekomendasi: daftarkan salah satu opsi `.id` di atas via registrar lokal (PANDI-terverifikasi, mis. Niagahoster/Rumahweb/Domainesia) agar terpercaya di mata pembaca Indonesia. Aktifkan proteksi WHOIS privacy jika tersedia (mengingat sensitivitas konten oposisi).
- **DNS & proteksi tambahan:** taruh **Cloudflare** di depan Vercel (mode proxy, bukan cuma DNS) untuk lapisan WAF, rate-limiting, dan mitigasi DDoS ekstra — lihat Bagian 9.

### 2.3 Aset yang sudah tersedia
- `logo.jpg` — logo resmi GMNI, akan diletakkan di folder root aset (`/public/brand/logo.jpg`). Perlu diturunkan jadi: favicon (multi-resolusi), logo versi putih (untuk latar gelap), dan versi ikon saja (untuk avatar default/watermark).

---

## 3. FILOSOFI DESAIN VISUAL

Desain **wajib diturunkan dari makna lambang GMNI**, bukan dipilih berdasarkan tren desain umum. Setiap keputusan warna/bentuk harus bisa dijawab: "ini mewakili elemen lambang yang mana?"

| Elemen Lambang | Makna Asli | Penerapan di UI |
|---|---|---|
| **Merah** | Keberanian militan | Warna aksen utama: tombol aksi (submit, publish), highlight breaking news, indikator status "aktif/live" |
| **Putih** | Kesucian arah perjuangan | Latar dasar (background) — dominan putih/off-white, bukan gelap, kesan bersih & lugas seperti media cetak |
| **Hitam** | Keteguhan tekad kader | Warna teks utama, header, footer — tegas dan mudah dibaca (kontras tinggi, aksesibilitas) |
| **Bintang** | Cita-cita kerakyatan | Dipakai sebagai ikon pencapaian/badge di profil kader (bukan sekadar dekorasi acak) |
| **Banteng** | Rakyat Marhaen yang dibela | Jadi motif watermark halus di halaman kategori "Marhaenisme", atau maskot ikon di halaman 404/kosong |
| **Tiga sudut (Trisila)** | Sosio-nasionalisme, Sosio-demokrasi, Ketuhanan | Bisa jadi motif garis/divider geometris berulang di section break, bukan literal digambar tiga sudut |

### 3.1 Aturan Anti-"AI Slop"
- **Jangan** pakai gradient ungu-biru generik ala startup SaaS.
- **Jangan** pakai font default sistem tanpa pertimbangan (Arial/generic sans) — pilih pasangan tipografi yang terasa "pers/jurnalistik": misal serif tegas untuk judul artikel (kesan otoritatif, seperti media cetak nasional), sans-serif untuk UI/body text.
- **Jangan** bikin ikon generik "flat illustration orang-orang abstrak" yang dipakai semua situs.
- **Harus** ada elemen yang jelas-jelas cuma masuk akal untuk GMNI: warna merah-putih-hitam yang konsisten, motif bintang/banteng, tone tulisan (headline) yang tegas & agitatif — bukan halus/soft seperti media lifestyle.
- Rujuk `/mnt/skills/public/frontend-design/SKILL.md` (atau setara di lingkungan pembangunan) untuk detail token desain saat implementasi.

### 3.2 Nada Tulisan (Tone of Voice)
Berdasarkan data ideologis yang diberikan (anti-imperialisme, anti-kapitalisme, berpihak ke rakyat kecil, Trisila): nada situs harus **lugas, berani, berpihak** — bukan "netral-datar" ala media mainstream. Ini memengaruhi microcopy (contoh: tombol bukan "Kirim" tapi bisa "Terbitkan Suara", pesan error tetap informatif tapi tidak kaku).

---

## 4. ARSITEKTUR INFORMASI (SITEMAP)

```
/ (Beranda)
├── /berita
│   ├── /berita/politik
│   ├── /berita/ekonomi
│   ├── /berita/hukum
│   ├── /berita/pendidikan
│   ├── /berita/lingkungan
│   ├── /berita/daerah
│   └── /berita/nasional
├── /marhaenisme                  ← kategori khusus (wajib ada)
├── /opini
├── /kaderisasi                   ← agenda & liputan internal organisasi (PPAB, KTD, KTM, KTP)
├── /tokoh                        ← profil tokoh/alumni kader
├── /tentang                      ← profil GMNI, sejarah, editable admin, seed dari data awal
├── /redaksi                      ← struktur redaksi & susunan pengurus (editable admin)
├── /pedoman-media-siber          ← legal
├── /hak-jawab                    ← legal (form pengajuan hak jawab)
├── /kontak-pengaduan             ← legal + form pengaduan
├── /kebijakan-privasi            ← legal (UU PDP)
├── /artikel/[slug]               ← halaman artikel individual
├── /kategori/[slug]
├── /tag/[slug]
├── /cari?q=                      ← pencarian situs
├── /leaderboard                  ← papan peringkat mingguan (publik, read-only utk non-kader)
│
├── /login
├── /daftar                       ← form pendaftaran kader; token undangan opsional
├── /lupa-password
│
├── /profil/[username]            ← profil publik kader (terlihat oleh semua, DM hanya sesama kader)
│
├── /dasbor (khusus kader login)
│   ├── /dasbor/tulis              ← editor artikel baru
│   ├── /dasbor/tulisan-saya       ← status semua submission (draft/review/revisi/terbit/ditolak)
│   ├── /dasbor/pesan               ← inbox DM
│   ├── /dasbor/notifikasi
│   ├── /dasbor/pencapaian          ← badge & histori leaderboard pribadi
│   ├── /dasbor/kas                 ← pengajuan iuran mingguan & status pembayaran pribadi
│   └── /dasbor/pengaturan          ← termasuk toggle "sembunyikan profil dari pencarian/DM"
│
└── /admin (khusus admin/role dgn izin)
    ├── /admin/redaksi              ← antrian review artikel masuk
    ├── /admin/artikel               ← kelola semua artikel (edit, jadwalkan, arsipkan, hapus)
    ├── /admin/pengguna              ← kelola akun kader, invite baru, suspend
    ├── /admin/peran                 ← RBAC: buat/edit role & hak akses tanpa kode
    ├── /admin/komentar               ← moderasi komentar
    ├── /admin/laporan                ← laporan penyalahgunaan DM/komentar
    ├── /admin/audit-log              ← jejak semua perubahan
    ├── /admin/leaderboard            ← atur/override pemenang "Penulis Terbaik"
    ├── /admin/halaman                ← edit konten halaman statis (Tentang, Redaksi, dll — no-code)
    ├── /admin/tampilan               ← pengaturan tema/branding dasar
    ├── /admin/iklan-donasi           ← kelola slot iklan/donasi
    ├── /admin/kas                   ← rekap, verifikasi, input tunai & ekspor iuran kader
    └── /admin/pengaturan             ← konfigurasi umum situs
```

### 4.1 Alur Registrasi & Login
- Tombol **Daftar** membuka form pendaftaran standar. Form yang sama tetap tersedia bila pengguna datang melalui tautan undangan yang tidak valid atau sudah dipakai; undangan yang valid dapat mengisi konteks pengundang.
- Pendaftaran terbuka membuat akun berstatus **PENDING** sampai diverifikasi Admin Redaksi. Tautan undangan valid tetap didukung sesuai mekanisme yang berlaku.
- Admin dan kader memakai **satu halaman dan satu mekanisme login**. Setelah autentikasi berhasil, tujuan diarahkan berdasarkan role/permission (admin ke `/admin`, kader ke `/dasbor`); tidak ada jalur login admin terpisah.
- Perubahan selama implementasi yang menyentuh alur ini harus terlebih dahulu dicatat di blueprint agar dokumen tetap menjadi sumber kebenaran.

---

## 5. PERAN & HAK AKSES (RBAC)

### 5.1 Prinsip
Sistem role **tidak boleh hardcoded**. Dibangun sebagai:
- **Role** = kumpulan **Permission** (izin granular).
- Admin (Super Admin) bisa membuat Role baru, mengganti nama, menghapus, dan mencentang/menghapus Permission dari UI dashboard `/admin/peran` — tanpa developer.

### 5.2 Role bawaan sistem (default, tidak bisa dihapus, hanya bisa diduplikasi jadi role baru)

| Role | Deskripsi | Permission Kunci |
|---|---|---|
| **Super Admin** | Akun pertama sistem, akses penuh mutlak | Semua permission, termasuk membuat/mengubah role lain |
| **Editor/Redaksi** | Bisa direview & diturunkan haknya dari Super Admin | Review, edit, publish, tolak artikel; moderasi komentar |
| **Kontributor (Kader)** | Role default akun kader baru | Tulis & submit artikel; kirim DM; komentar; edit profil sendiri |
| **Pembaca Terdaftar** *(opsional, jika nanti dibuka)* | Akun non-kader | Hanya baca, komentar (dengan verifikasi), tidak bisa menulis/DM |

### 5.3 Struktur Permission (contoh granularitas)
`artikel.buat`, `artikel.edit_milik_sendiri`, `artikel.edit_semua`, `artikel.publish`, `artikel.hapus`, `artikel.jadwalkan`, `komentar.moderasi`, `pengguna.undang`, `pengguna.suspend`, `role.kelola`, `halaman_statis.edit`, `leaderboard.override`, `laporan.tinjau`, `audit_log.lihat`, `kas.kelola` *(mengelola, memverifikasi, mencatat pembayaran tunai, dan mengekspor rekap iuran kas)*, `wilayah.kelola_kanal_daerah` *(disiapkan untuk Fase future: DPC/kanal daerah)*.

Permission `kas.kelola` diberikan kepada Super Admin dan dapat diberikan melalui `/admin/peran` kepada Editor atau role khusus **Bendahara**. Akses ke `/admin/kas`, setiap endpoint terkait, dan item navigasi wajib mengikuti permission ini, bukan hanya nama role.

### 5.4 Ekspansi ke depan (arsitektur harus mendukung, walau belum diaktifkan di Fase 1)
Struktur data role & permission dirancang **multi-tenant siap pakai** agar nanti bisa dibuat konsep **"kanal daerah" (DPC)** dengan admin lokal per cabang, tanpa migrasi database besar-besaran — cukup aktifkan fitur & buat role baru lewat UI yang sudah ada.

---

## 6. ALUR EDITORIAL (CONTENT WORKFLOW)

### 6.1 Status artikel (state machine)
```
DRAFT → DIAJUKAN (submitted) → SEDANG_DITINJAU (in review)
  → [DIMINTA_REVISI → DRAFT (loop balik ke penulis)]
  → DISETUJUI → TERBIT (published)
  → DITOLAK (rejected, dengan catatan alasan wajib diisi admin)
  → DIARSIPKAN (archived, artikel lama disembunyikan tanpa dihapus)
```

### 6.2 Aturan penting
- Kader **tidak bisa** langsung publish sendiri — semua wajib lewat redaksi (Editor/Admin).
- Saat admin mengedit tulisan kader, sistem **wajib mencatat audit log**: siapa, kapan, apa yang diubah (lihat Bagian 9.2).
- Penjadwalan (`artikel.jadwalkan`) memungkinkan artikel disetujui tapi tayang otomatis di waktu tertentu.
- Setiap perubahan status memicu **notifikasi ke penulis** lewat kombinasi: email + WhatsApp + notifikasi dashboard (in-app).
- Field **visibilitas nama penulis** per artikel, dikontrol admin, dengan 3 opsi:
  1. **Nama asli** — tampil & tertaut ke `/profil/[username]`.
  2. **Nama samaran/redaksi** — admin isi nama tampilan manual (misal "Kontributor Investigasi"), **TIDAK** tertaut ke profil manapun, tidak bisa diklik.
  3. **Atas nama Redaksi** — byline generik "Redaksi Suara Marhaen", tanpa individu.
- Jika opsi 2 dipilih: artikel tersebut **otomatis dikecualikan** dari seluruh sistem gamifikasi/leaderboard (lihat Bagian 8.4), dan penulis asli mendapat opsi tambahan untuk **menyembunyikan profil pribadinya** dari pencarian & DM selama periode sensitif (toggle manual di `/dasbor/pengaturan`, independen dari status artikel).

---

## 7. SKEMA DATA (ENTITAS & FIELD)

Ini adalah rancangan model data konseptual — acuan untuk membuat skema database (lihat Bagian 10 untuk pilihan teknologi).

### 7.1 `User`
```
id, nama_lengkap, username (unik), email, nomor_wa (terverifikasi OTP),
password_hash, foto_profil, bio (long text), daerah_asal/DPC,
role_id (FK → Role), status_akun (aktif/suspend),
profil_tersembunyi (boolean, default false),
diundang_oleh (FK → User, admin yang invite), token_undangan,
tanggal_bergabung, terakhir_aktif
```

### 7.2 `Role` & `Permission`
```
Role: id, nama, deskripsi, dibuat_oleh (FK → User), is_system_default (boolean)
Permission: id, kode (mis. "artikel.publish"), deskripsi
RolePermission: role_id, permission_id  (tabel pivot many-to-many)
```

### 7.3 `Artikel`
```
id, judul, slug, konten (rich text/HTML), ringkasan, gambar_utama,
kategori_id (FK), tag[] (many-to-many),
penulis_id (FK → User), status, visibilitas_penulis (asli/samaran/redaksi),
nama_tampilan_kustom (jika samaran),
dikecualikan_dari_leaderboard (boolean, auto-true jika samaran),
disetujui_oleh (FK → User admin), catatan_revisi,
jumlah_dilihat, jumlah_dibagikan, jumlah_komentar,
tanggal_dibuat, tanggal_diajukan, tanggal_terbit, tanggal_dijadwalkan
```

### 7.4 `Kategori` & `Tag`
```
Kategori: id, nama, slug, deskripsi   (termasuk kategori tetap "Marhaenisme")
Tag: id, nama, slug
```

### 7.5 `Komentar`
```
id, artikel_id (FK), user_id/nama_tamu, isi, status (tayang/disembunyikan/dihapus),
terverifikasi_via (recaptcha/otp), dilaporkan (boolean), tanggal
```

### 7.6 `PesanLangsung (DM)`
```
Percakapan: id, peserta[] (2× FK → User)
Pesan: id, percakapan_id, pengirim_id, isi, dibaca (boolean), tanggal
Laporan: id, pesan_id/percakapan_id, pelapor_id, alasan, status_tinjau, ditinjau_oleh
```

### 7.7 `Leaderboard` & `Pencapaian`
```
LeaderboardMingguan: id, minggu_mulai, minggu_selesai, kategori
  (penulis_terbaik/penulis_terajin/pembaca_teraktif/paling_aktif_diskusi/paling_banyak_share),
  user_id (FK), nilai/skor, dipilih_manual_oleh (FK admin, khusus kategori "penulis_terbaik")

Pencapaian (Badge): id, user_id, jenis_badge, minggu_periode, tanggal_diperoleh
  (disimpan permanen sebagai "trophy case" di profil, walau leaderboard mingguan sudah reset)

StreakDM: id, user_id_a, user_id_b, jumlah_hari_beruntun, terakhir_interaksi
```

### 7.8 `AuditLog`
```
id, aktor_id (FK → User/admin), aksi, entitas_terdampak (tipe + id),
data_sebelum (snapshot), data_sesudah (snapshot), alamat_ip, tanggal
```

### 7.9 `HalamanStatis` (untuk konten no-code)
```
id, slug (mis. "tentang", "redaksi", "pedoman-media-siber"),
judul, konten (rich text, editable admin), terakhir_diubah_oleh, tanggal
```

### 7.10 `LangganNewsletter`
```
id, email, status (aktif/berhenti), tanggal_daftar
```

### 7.11 `SlotIklanDonasi`
```
id, posisi (header/sidebar/inline-artikel/footer), tipe (iklan/donasi),
gambar/kode_embed, tautan_tujuan, aktif (boolean), tanggal_mulai, tanggal_selesai
```

### 7.12 `KonfigurasiIuranKas`
```
id (singleton), nominal_per_minggu (Rupiah), diubah_oleh (FK → User),
tanggal_diperbarui
```
Nominal berlaku sebagai acuan untuk pengajuan baru. Nilai nominal yang sudah ditetapkan pada minggu/pengajuan lama harus tetap tersimpan sebagai snapshot agar perubahan tarif tidak mengubah histori pembayaran.

### 7.13 `IuranKas`, `PembayaranKas` & `BuktiKas`
```
IuranKas: id, kader_id (FK → User), minggu_mulai (Senin WIB),
  nominal (snapshot Rupiah), status (BELUM_BAYAR/MENUNGGU_VERIFIKASI/LUNAS),
  tanggal_lunas, UNIQUE(kader_id, minggu_mulai)

PembayaranKas: id, kader_id (FK → User), tanggal_bayar, jumlah_minggu,
  total_nominal, metode (TRANSFER/TUNAI), catatan,
  status_verifikasi (MENUNGGU_VERIFIKASI/DISETUJUI/DITOLAK),
  diverifikasi_oleh (FK opsional → User), diverifikasi_at, alasan_penolakan,
  dibuat_at

AlokasiIuranKas: pembayaran_id (FK → PembayaranKas),
  iuran_kas_id (FK → IuranKas), nominal (snapshot), UNIQUE(pembayaran_id, iuran_kas_id)
Relasi many-to-many mempertahankan riwayat beberapa pengajuan (termasuk
yang ditolak) untuk minggu yang sama.

BuktiKas: id, pembayaran_id (FK → PembayaranKas), storage_key (path privat),
  nama_file, tipe_konten, ukuran_byte, diunggah_at
```
Satu pengajuan dapat mengalokasikan pembayaran untuk minggu berjalan dan sejumlah minggu ke depan tanpa batas maksimum jumlah minggu. Setiap minggu kader hanya boleh memiliki satu alokasi aktif yang menunggu verifikasi atau sudah lunas; validasi harus atomik untuk mencegah pengajuan bersamaan yang menggandakan minggu. Pembayaran yang ditolak tetap tersimpan sebagai riwayat, tetapi alokasi minggu dibuka kembali untuk pengajuan baru. `BELUM_BAYAR` dan `MENUNGGAK` dapat dibedakan pada tampilan setelah tenggat minggu berlalu; usulan default tenggat adalah akhir minggu berjalan dalam zona WIB, dan minggu mendatang yang belum dibayar bukan tunggakan. Bukti disimpan privat dan hanya dapat diakses oleh kader pemilik serta petugas yang berhak.

---

## 8. SPESIFIKASI MODUL FITUR

### 8.1 Sistem Redaksi (CMS)
- Editor artikel **WYSIWYG/rich text** dengan dukungan: gambar, embed video (YouTube), kutipan, heading, bold/italic, link.
- Draft otomatis tersimpan (autosave) saat kader menulis.
- Dashboard admin `/admin/redaksi`: daftar antrian artikel masuk, filter berdasarkan status/kategori/penulis, aksi cepat (setujui/tolak/minta revisi) langsung dari daftar.
- Penjadwalan tayang (`tanggal_dijadwalkan`) dengan cron job otomatis untuk publish tepat waktu.

### 8.2 SEO (agar tulisan muncul di Google)
- **Meta tag dinamis** per artikel: title, description, Open Graph image, Twitter Card.
- **Structured data (Schema.org `NewsArticle`)** disematkan otomatis di setiap halaman artikel.
- `sitemap.xml` dan `robots.txt` digenerate otomatis (update tiap ada artikel baru).
- URL slug bersih & deskriptif (`/artikel/kritik-kebijakan-tambang-pesisir`, bukan `/artikel/id123`).
- Kecepatan loading tinggi (Next.js SSR/ISR + image optimization otomatis) — Google memberi skor lebih baik untuk situs cepat.
- Integrasi **Google Search Console** & **Google Analytics 4** sejak hari pertama peluncuran.
- Artikel lama tetap dapat diakses (tidak 404) — pakai status "diarsipkan", bukan dihapus permanen, demi menjaga backlink & SEO historis.
- RSS feed (`/rss.xml`) untuk distribusi otomatis.

### 8.3 Komentar
- Terbuka untuk publik, tapi setiap komentator (baik kader login maupun pengunjung) wajib lewat **verifikasi anti-bot**: kombinasi Google reCAPTCHA v3 (invisible, tidak mengganggu UX) + opsi verifikasi nomor WA (OTP) untuk pengunjung yang belum pernah verifikasi di perangkat itu — tujuannya ganda: cegah spam bot **dan** dapat data kasar seberapa banyak pengguna nyata yang berinteraksi.
- Admin/Editor bisa: sembunyikan, hapus, atau tandai komentar sebagai "dilaporkan".
- Pengunjung bisa melaporkan komentar orang lain (tombol "Laporkan").

### 8.4 Gamifikasi & Leaderboard
- **Reset mingguan** (setiap Senin 00:00 WIB, via cron job).
- **5 kategori leaderboard:**
  1. **Penulis Terbaik** — 100% kurasi manual admin/redaksi (bukan algoritmik), dipilih dari artikel yang terbit minggu itu.
  2. **Penulis Terajin** — otomatis dari jumlah artikel yang **berhasil terbit** (bukan sekadar submit) minggu itu.
  3. **Pembaca Teraktif** — otomatis dari jumlah artikel unik yang dibaca (tracked via sesi login) minggu itu.
  4. **Paling Aktif Diskusi** — otomatis dari jumlah komentar yang ditulis (dan tidak dihapus/disembunyikan admin) minggu itu.
  5. **Paling Banyak Membagikan** — otomatis dari klik tombol share yang tercatat per user login minggu itu.
- **Pengecualian mutlak:** artikel dengan `visibilitas_penulis = samaran` **tidak dihitung** di kategori manapun — baik untuk views, share, maupun status "terbit" milik penulis tsb.
- **Badge/Trophy case**: setiap kali menang kategori, tersimpan permanen di `/dasbor/pencapaian` dan tampil di `/profil/[username]` (mis. lencana bertuliskan "Penulis Terajin — Minggu 12, 2026"), agar bisa "dipamerin" secara berkelanjutan, bukan cuma nongol seminggu lalu hilang.
- **Halaman publik `/leaderboard`**: bisa dilihat siapa saja (termasuk non-kader), read-only.

### 8.5 Profil & Direct Message (Social Layer)
- **Profil (`/profil/[username]`)**: foto, nama, bio lengkap, daerah/DPC asal, daftar artikel terbit (yang tidak disembunyikan), badge pencapaian, tombol "Kirim Pesan" (hanya aktif untuk sesama kader yang login).
- **Visibilitas**: profil terlihat oleh siapa saja (publik), TAPI tombol DM hanya berfungsi antar-kader (role Kontributor/Editor/Admin) yang sudah login. Pengunjung non-kader hanya bisa melihat, tidak bisa mengirim pesan.
- **Toggle privasi individu**: kader bisa menyembunyikan profilnya dari hasil pencarian & dari daftar kontak DM (berguna khusus untuk penulis konten sensitif), independen dari pengaturan visibilitas artikel.
- **DM real-time**: chat 1-on-1 antar kader, dengan indikator "dibaca"/read receipt.
- **Streak DM**: indikator visual (mis. ikon api, terinspirasi mekanisme "flame" TikTok/Snapchat) yang menyala selama dua kader saling membalas pesan dalam rentang waktu tertentu setiap hari; padam otomatis jika terputus.
- **Report & Block**: tiap pesan/percakapan bisa dilaporkan ke admin (`/admin/laporan`), dan pengguna bisa memblokir kontak tertentu secara mandiri.
- **Moderasi admin**: admin bisa meninjau laporan (bukan mengintip semua DM secara bebas) — akses ke isi pesan hanya dibuka saat ada laporan resmi yang perlu ditinjau, untuk menjaga ekspektasi privasi wajar.

### 8.6 Notifikasi
Kombinasi tiga kanal, dikirim bersamaan untuk event penting (status artikel, ada DM baru, menang leaderboard):
- **Email** (transactional email service)
- **WhatsApp** (via WhatsApp Business API/provider pihak ketiga)
- **In-app** (lonceng notifikasi di dashboard `/dasbor/notifikasi`)

### 8.7 Newsletter
- Form subscribe email di footer & akhir artikel.
- Kirim ringkasan mingguan/artikel terbaru otomatis (via email service terjadwal).
- Halaman unsubscribe wajib ada (kepatuhan anti-spam & UU PDP).

### 8.8 Halaman Legal & Redaksi
- **Pedoman Media Siber** — mengacu prinsip Pedoman Pemberitaan Media Siber (Dewan Pers) — penting untuk kredibilitas & perlindungan hukum, khususnya karena sikap editorial oposisi.
- **Hak Jawab** — form resmi bagi pihak yang merasa dirugikan pemberitaan untuk mengajukan klarifikasi/hak jawab.
- **Redaksi** — struktur susunan redaksi & pengurus, **konten editable oleh admin** via `/admin/halaman` (karena struktur organisasi berubah tiap periode).
- **Kontak/Pengaduan** — form pengaduan resmi + kontak email/WA redaksi.
- **Kebijakan Privasi** — kepatuhan UU PDP (Pelindungan Data Pribadi) No. 27/2022: jelaskan data apa yang dikumpulkan (nama, email, nomor WA, cookies), untuk apa, dan hak pengguna.

### 8.9 Cookies & Consent
- Cookie esensial (sesi login), analitik (GA4), preferensi, dan (nanti) iklan.
- **Cookie consent banner** wajib muncul di kunjungan pertama, sesuai kepatuhan UU PDP — pengguna bisa terima semua/hanya esensial.

### 8.10 Monetisasi (Iklan & Donasi)
- Slot iklan fleksibel: header banner, sidebar, native inline-artikel, footer — dikelola admin lewat `/admin/iklan-donasi` (upload gambar/kode embed, atur jadwal tayang) **tanpa developer**.
- Slot donasi: tombol/banner "Dukung Perjuangan Ini" dengan tautan ke platform donasi (mis. Kitabisa/transfer manual/QRIS) — bisa diaktifkan kapan saja lewat dashboard yang sama.
- Sistem **siap pakai** sejak awal (field database sudah ada), meski slot-nya belum harus terisi konten di hari peluncuran.

### 8.11 Iuran Kas Kader
- **Sifat iuran:** mingguan, tanpa batas jumlah minggu yang dapat dibayar sekaligus. Kader dapat membayar minggu berjalan atau mengalokasikan pembayaran ke beberapa minggu mendatang.
- **Nominal:** nominal per minggu dikelola melalui konfigurasi kas oleh petugas berpermission `kas.kelola`; nominal yang berlaku disalin ke catatan minggu/pengajuan sebagai snapshot. Total pengajuan dihitung dari jumlah minggu × nominal yang berlaku.
- **Dashboard kader `/dasbor/kas`:** tampilkan status per minggu dan riwayat pengajuan. Form mencakup jumlah minggu, tanggal pembayaran, nominal/total yang dihitung, unggah bukti transfer/foto, dan catatan opsional. Kader hanya dapat melihat pengajuan, bukti, dan alokasi miliknya.
- **Ringkasan kader yang berorientasi tindakan:** tampilkan minggu lunas, menunggu verifikasi, dan menunggak sampai minggu berjalan (jangan memasukkan minggu mendatang ke metrik); tampilkan jumlah minggu dan total nominal tunggakan. Pengajuan yang ditolak memperlihatkan alasan dan CTA untuk mengisi ulang minggu yang ditolak tanpa mengubah riwayat lama.
- **Dashboard admin/bendahara `/admin/kas`:** tampilkan rekap per kader dalam matrix minggu kalender untuk tahun yang dipilih. Sediakan filter periode, kader, cabang/DPC, komisariat, dan status; tampilkan status yang dapat dibedakan secara visual maupun teks: lunas, menunggu verifikasi, belum bayar, menunggak untuk minggu yang telah lewat, serta minggu mendatang.
- **Verifikasi:** petugas dengan `kas.kelola` dapat meninjau bukti dan menyetujui atau menolak pengajuan. Penolakan wajib menyimpan alasan; minggu yang ditolak kembali tersedia untuk pengajuan, sementara riwayat dan bukti lama tetap tercatat. Persetujuan mengubah seluruh alokasi minggu terkait menjadi lunas secara atomik.
- **Antrean bendahara:** urutkan pengajuan menunggu dari yang terlama dan tampilkan umur antrean dalam hari, nominal, tanggal pembayaran, minggu alokasi, bukti, serta catatan agar bendahara dapat menentukan prioritas dan menghindari pengajuan lama terabaikan.
- **Pembayaran tunai:** Bendahara dapat mencatat pembayaran langsung dengan kader, minggu yang dibayar, nominal, tanggal, dan catatan; catatan harus menyimpan petugas pencatat dan tidak memerlukan unggah bukti transfer.
- **Ekspor:** ekspor rekap CSV untuk periode terpilih dengan status per minggu dan jumlah total. Lindungi sel spreadsheet dari formula injection dan batasi akses ekspor ke `kas.kelola`.
- **Keamanan & audit:** semua operasi memvalidasi sesi dan permission pada server. Bukti pembayaran disimpan di object storage privat; unduhan hanya melalui akses terotorisasi/signed URL yang terbatas. Pengajuan, perubahan status, alasan penolakan, input tunai, perubahan nominal, dan ekspor dicatat sesuai kebijakan audit.
- **Konfigurasi storage:** bucket `bukti-kas` (atau nama yang ditetapkan melalui `SUPABASE_KAS_BUCKET`) harus dibuat privat di Supabase Storage. Server memakai `SUPABASE_SERVICE_ROLE_KEY`; kunci ini tidak boleh diekspos ke client atau diberi prefix `NEXT_PUBLIC_`. Tautan bukti bersifat sementara dan hanya dibuat setelah pemeriksaan hak akses.
- **Status matrix:** `MENUNGGU_VERIFIKASI` dan `LUNAS` berasal dari status alokasi/pengajuan. `BELUM_BAYAR` dan `MENUNGGAK` ditentukan dari minggu dan tenggat yang ditetapkan; minggu mendatang tidak ditandai menunggak.
- **Operasional sebelum dibuka:** rekening/QRIS resmi dan tarif aktif perlu disiapkan petugas `kas.kelola`. Jika konfigurasi belum ada, dashboard harus menjelaskan penghambatnya dan tidak mengizinkan kader mengirim pengajuan yang tidak dapat dihitung atau dibayar dengan aman.
- **Arah UI/UX kas:** tampilkan informasi dengan hierarki yang tenang dan tepercaya: merah GMNI sebagai aksen terukur, latar netral hangat, teks arang, permukaan putih, ruang yang cukup, batas halus, dan tipografi konsisten. Hindari menjadikan warna dekoratif atau kode warna sebagai satu-satunya pembawa makna.
- **Alur kader:** prioritaskan kewajiban/status minggu berjalan dan nominal sebelum form; tunjukkan rekening/QRIS resmi hanya dari konfigurasi bendahara; susun pengajuan sebagai langkah pilih periode, periksa total, unggah bukti, dan kirim. Jika pembayaran belum siap, jelaskan penghambatnya secara aman. Kalender dan riwayat menjadi informasi sekunder yang tetap mudah dijangkau.
- **Alur bendahara:** sediakan pintasan dari ringkasan ke antrean verifikasi, tampilkan jumlah yang menunggu, dan utamakan pengajuan tertua. Pengaturan tarif, pencatatan tunai, analitik, serta matriks tahunan dipisahkan secara visual dari pekerjaan verifikasi harian.
- **Responsif & aksesibilitas:** formulir, tombol, filter, antrean, dan tabel harus nyaman digunakan di ponsel maupun desktop; gunakan label teks bersama warna/ikon untuk status, kontras yang memadai, fokus keyboard yang terlihat, target sentuh lapang, dan hierarki heading yang benar.

---

## 9. KEAMANAN & PRIVASI

### 9.1 Ancaman spesifik yang perlu diantisipasi
Karena posisi editorial situs ini adalah oposisi kritis terhadap pemerintah, risiko yang lebih tinggi dari situs berita biasa:
- **DDoS/serangan volumetrik** saat artikel kontroversial viral.
- **Upaya defacement/hack** untuk membungkam narasi.
- **Doxing** terhadap penulis investigatif via kebocoran data.
- **Serangan spam/bot** di kolom komentar untuk membanjiri diskusi (brigading).

### 9.2 Langkah mitigasi wajib
- **Cloudflare (proxy mode)** di depan Vercel: WAF (Web Application Firewall), rate limiting per-IP, mitigasi DDoS layer 3/4/7.
- **Rate limiting aplikasi**: batasi percobaan login, submit komentar, dan request API per user/IP dalam rentang waktu tertentu.
- **HTTPS/SSL wajib** di semua endpoint (otomatis via Vercel + Cloudflare).
- **Audit log menyeluruh** (lihat skema `AuditLog` di 7.8): setiap create/update/delete pada artikel, pengguna, role, dan halaman statis tercatat dengan snapshot sebelum-sesudah, aktor, dan waktu — untuk transparansi internal & forensik jika terjadi insiden.
- **Backup rutin otomatis** database (harian) dengan retensi minimal 30 hari, disimpan terpisah dari server utama.
- **Enkripsi data sensitif** (password di-hash dengan bcrypt/argon2; nomor WA & email disimpan dengan akses terbatas per-role).
- **Proteksi anonimitas berlapis** (lihat 6.2): artikel samaran tidak tertaut ke profil; profil bisa disembunyikan mandiri; keduanya independen satu sama lain sehingga kegagalan satu lapis tidak membongkar identitas.
- **2FA (autentikasi dua faktor)** direkomendasikan wajib untuk akun Admin & Editor (bukan opsional), mengingat level akses mereka.

---

## 10. TECH STACK & INFRASTRUKTUR

Dipilih berdasarkan: kecocokan dengan Vercel (preferensi hosting), kebutuhan SEO tinggi, kebutuhan real-time (DM/streak), dan supaya admin bisa kelola semuanya tanpa developer setelah serah terima.

| Layer | Pilihan | Alasan |
|---|---|---|
| **Framework** | Next.js (App Router, TypeScript) | SSR/ISR bawaan = SEO terbaik untuk situs berita; native di Vercel |
| **Styling** | Tailwind CSS | Cepat diimplementasi sesuai design token GMNI (Bagian 3), konsisten |
| **Database** | PostgreSQL (mis. via Neon/Vercel Postgres) | Relasional — cocok untuk data terstruktur (artikel, user, role, leaderboard) dengan relasi kompleks |
| **ORM** | Prisma | Skema jelas, migrasi aman, cocok untuk tim yang berganti developer di masa depan (dokumentasi skema otomatis) |
| **Autentikasi** | NextAuth/Auth.js + sistem invite token kustom | Login aman, mendukung role-based session |
| **Media Storage** | Vercel Blob / Cloudinary | Vercel serverless tidak punya filesystem persisten — gambar/media wajib di object storage terpisah |
| **Real-time (DM & Streak)** | Pusher / Ably / Supabase Realtime | Vercel serverless tidak cocok untuk koneksi WebSocket persisten — perlu layanan real-time terkelola |
| **Email transactional** | Resend / SendGrid | Untuk notifikasi & newsletter |
| **WhatsApp OTP/Notifikasi** | Provider WA Business API (mis. Fonnte/Twilio WhatsApp API) | Verifikasi komentar & notifikasi status tulisan |
| **Anti-bot** | Google reCAPTCHA v3 | Invisible, tidak ganggu UX pembaca |
| **CDN & WAF** | Cloudflare (di depan Vercel) | Keamanan tambahan (lihat Bagian 9) |
| **Analytics** | Google Analytics 4 + Google Search Console | Pantau trafik & performa SEO |
| **Error monitoring** | Sentry | Pantau bug produksi secara real-time |
| **Cron jobs** | Vercel Cron | Reset leaderboard mingguan, publish artikel terjadwal, kirim newsletter berkala |
| **Search internal** | PostgreSQL full-text search (tahap awal) → upgrade ke Algolia/Meilisearch jika traffic besar | Mulai sederhana, upgrade sesuai kebutuhan |

---

## 11. RENCANA FASE PEMBANGUNAN (ROADMAP)

> Catatan: proyek ini didokumentasikan penuh dari awal sampai akhir (sesuai permintaan), namun **build tetap disarankan berurutan per fase** demi menjaga stabilitas — setiap fase menghasilkan produk yang sudah bisa dipakai, bukan menunggu semuanya selesai baru bisa dipakai.

### **FASE 0 — Fondasi**
- Setup repo, Next.js + Tailwind + Prisma + database.
- Setup domain, hosting Vercel, Cloudflare.
- Implementasi design system dasar (Bagian 3): warna, tipografi, komponen dasar (tombol, kartu, navigasi) memakai `logo.jpg`.
- Skema database inti: `User`, `Role`, `Permission`, `Artikel`, `Kategori`, `HalamanStatis`.

### **FASE 1 — MVP Portal Berita**
- Sistem invite & registrasi kader.
- Editor artikel + alur redaksi lengkap (draft → review → publish, termasuk revisi & penolakan).
- Kategori (termasuk Marhaenisme), tag, halaman kategori.
- Halaman statis: Tentang, Redaksi, Pedoman Media Siber, Hak Jawab, Kontak/Pengaduan, Kebijakan Privasi (semua editable admin).
- Konten seed dari data GMNI/Marhaenisme (Bagian 12).
- SEO dasar (meta tag, sitemap, schema.org, GA4, Search Console).
- Cookie consent.
- RBAC dasar (Super Admin, Editor, Kontributor) + panel `/admin/peran`.
- Audit log dasar.
- Keamanan dasar: rate limiting, Cloudflare WAF, backup otomatis, HTTPS.
- **Output Fase 1: situs berita fungsional penuh, siap tayang publik dengan alur redaksi lengkap.**

### **FASE 2 — Komunitas & Interaksi**
- Kolom komentar (+ reCAPTCHA/OTP WA, moderasi admin).
- Newsletter & sistem notifikasi (email + WA + in-app).
- Toggle visibilitas nama penulis (asli/samaran/redaksi) + toggle sembunyikan profil.
- Profil publik kader (`/profil/[username]`) dengan bio lengkap.

### **FASE 3 — Jaringan Sosial & Gamifikasi**
- Direct Message antar-kader (real-time) + streak.
- Report & block + panel `/admin/laporan`.
- Leaderboard mingguan (5 kategori) + sistem badge/trophy case permanen.
- Pengecualian otomatis artikel samaran dari sistem skor.

### **FASE 4 — Monetisasi & Penyempurnaan**
- Slot iklan & donasi (`/admin/iklan-donasi`).
- 2FA untuk Admin/Editor.
- Optimasi performa lanjutan, search upgrade jika diperlukan.
- Persiapan ekspansi "kanal daerah/DPC" (jika organisasi memutuskan lanjut ke sana).

### **FASE 5 — Operasional Organisasi: Iuran Kas Kader**
- Konfigurasi nominal iuran mingguan dan skema data pembayaran/alokasi/bukti.
- Pengajuan pembayaran mingguan dan multi-minggu ke depan oleh kader, termasuk unggah bukti privat.
- Verifikasi pembayaran, penolakan dengan alasan, pencatatan pembayaran tunai, dan audit oleh role yang memiliki `kas.kelola`.
- Matrix rekap tahunan serta ekspor CSV per periode untuk Admin/Bendahara.
- Ringkasan kader untuk minggu lunas/menunggu/menunggak hingga pekan berjalan, total nominal tunggakan, dan CTA ajukan ulang setelah penolakan.
- Antrean verifikasi yang memperlihatkan umur pengajuan untuk membantu bendahara memprioritaskan transaksi tertua.
- Pastikan rekening/QRIS dan tarif aktif tersedia sebelum menganggap alur pembayaran siap operasional.
- **Output Fase 5:** alur kas mingguan dapat ditelusuri dari pengajuan sampai verifikasi dan rekap.

---

## 12. KONTEN SEED AWAL

Data yang diberikan di awal percakapan (identitas GMNI, sejarah fusi, Marhaenisme, makna lambang, sistem kaderisasi, tokoh nasional) **digunakan langsung sebagai konten default**, bukan hanya referensi gaya. Pemetaannya:

| Data Sumber | Ditaruh di Halaman | Status |
|---|---|---|
| Identitas dasar, tujuan, azas | `/tentang` | Seed awal, **editable admin** via `/admin/halaman` |
| Sejarah kelahiran & fusi (tabel 3 organisasi) | `/tentang` (section sejarah) | Seed awal, editable |
| Pemahaman Marhaenisme, Trisila | `/marhaenisme` (halaman kategori, dijadikan artikel "pinned"/tetap di atas) | Seed awal, editable |
| Makna lambang | `/tentang` (section identitas visual) — juga jadi rujukan desain (Bagian 3) | Seed awal, editable |
| Sistem kaderisasi (PPAB–KTD–KTM–KTP) | `/kaderisasi` | Seed awal, editable |
| Tokoh nasional kader | `/tokoh` | Seed awal per tokoh (satu entri per nama), editable/nambah admin |
| Struktur kepengurusan **saat ini** | `/redaksi` | **TIDAK di-hardcode** — kosong di seed awal, wajib diisi manual oleh admin karena struktur berubah tiap periode kepengurusan |

---


## 13. RADAR NARASI & POLA KAMPANYE (AI / SCRAPING ANALYZER)

### 13.1 Apa itu Fitur Ini?

Radar Narasi & Pola Kampanye adalah modul analisis yang memungkinkan kader GMNI untuk mengumpulkan, menganalisis, dan memvisualisasikan pola narasi dari berbagai sumber media/topik menggunakan **API AI milik kader sendiri (BYOK — Bring Your Own Key)**. Tujuannya adalah mendeteksi indikasi kemiripan narasi, lonjakan waktu kemunculan isu, dan klaster sumber yang menyebarkan framing serupa — sebagai bahan kajian atau opini kader.

**Prinsip utama:** Hasil analisis adalah **indikasi pola, bukan vonis mutlal**. Sistem tidak menetapkan kebenaran berita. Verifikasi manual oleh kader/redaksi tetap diperlukan.

---

### 13.2 Tujuan Produk

| Tujuan | Deskripsi |
|--------|-----------|
| Deteksi pola narasi | Identifikasi kemiripan judul, ringkasan, atau framing antar sumber. |
| Deteksi lonjakan waktu | Temukan lonjakan jumlah sumber yang membahas topik serupa dalam rentang waktu singkat. |
| Klaster sumber | Kelompokkan sumber yang menggunakan sudut pandang atau kata kunci serupa. |
| Bahan kajian & opini | Hasilkan format teks siap pakai yang bisa disalin untuk tulisan opini kader. |
| Follow-up diskusi | Chat bot terikat konteks analisis untuk memperdalam sudut pandang. |

### 13.3 Skema Data (Tambahan ke `prisma/schema.prisma`)

Tambahkan model berikut ke file skema Prisma. Setiap model dilengkapi komentar untuk AI agent yang melanjutkan proyek.

```prisma
/// Kunci AI milik kader (BYOK). Disimpan terenkripsi, tidak pernah dikirim ke client.
model AiApiKey {
  id            String   @id @default(cuid())
  userId        String   @unique
  encryptedKey  String   // Hasil enkripsi simetris server-side. Jangan simpan plainteks.
  provider      String   // mis. "openrouter", "groq", "google", "openai"
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  user          User     @relation(fields: [userId], references: [id])
}

/// Laporan analisis satu topik yang dibuat oleh kader.
model RadarLaporan {
  id          String   @id @default(cuid())
  userId      String
  topik       String   // Kata kunci atau topik yang dianalisis
  status      String   // MENUNGGU, PROSESA, SELESAI, GAGAL
  progres     Int      @default(0) // 0-100
  errorMsg    String?  // Pesan error spesifik jika status GAGAL
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  sumber      RadarSumber[]
  pola        RadarPola[]
  chatSesi    RadarChatSesi[]
  user        User     @relation(fields: [userId], references: [id])
}

/// Sumber individu yang di-scrape dalam satu laporan.
model RadarSumber {
  id          String   @id @default(cuid())
  laporanId   String
  url         String
  judul       String?
  ringkasan   String?
  tanggal     DateTime?
  status      String   // BERHASIL, GAGAL, TIMEOUT
  errorMsg    String?
  laporan     RadarLaporan @relation(fields: [laporanId], references: [id], onDelete: Cascade)
}

/// Pola narasi yang terdeteksi oleh AI dalam satu laporan.
model RadarPola {
  id          String   @id @default(cuid())
  laporanId   String
  jenis       String   // KEMIRIPIAN, LONJAKAN_WAKTU, KLUSTER_NARASI
  judul       String
  deskripsi   String
  confidence  Float    // 0-1. Indikasi, bukan kepastian.
  laporan     RadarLaporan @relation(fields: [laporanId], references: [id], onDelete: Cascade)
}

/// Sesi chat follow-up yang terikat pada satu laporan analisis.
model RadarChatSesi {
  id          String   @id @default(cuid())
  laporanId   String
  pesan       String
  role        String   // USER, ASSISTANT
  createdAt   DateTime @default(now())
  laporan     RadarLaporan @relation(fields: [laporanId], references: [id], onDelete: Cascade)
}
```

**Catatan untuk implementasi:**
- Jangan lupa menjalankan `prisma migrate dev` atau `prisma db push` setelah menambahkan model.
- Tambahkan index pada `RadarLaporan(userId, status, createdAt)` untuk query daftar laporan cepat.

---

### 13.4 Pemetaan Rute & Hak Akses

Halaman berada di `app/(dasbor)/dasbor/radar/`, sedangkan Route Handler berada di `app/api/radar/`. Semua halaman dan API memeriksa `getActiveSessionUser()`; semua akun aktif yang sudah login dapat menggunakan Radar tanpa bergantung pada role atau permission RBAC. Akses laporan dan API key tetap dibatasi pada pemiliknya.

| Route | Method | Akses | Fungsi |
|-------|--------|-------|--------|
| `/dasbor/radar` | GET | Kader aktif | Halaman utama: daftar laporan + form buat analisis baru + pengaturan API key |
| `/dasbor/radar/analisis/[id]` | GET | Kader aktif + pemilik laporan | Detail hasil analisis dengan toggle tampilan |
| `/api/radar` | GET | Kader aktif | Daftar laporan milik user yang login |
| `/api/radar` | POST | Kader aktif | Buat analisis baru |
| `/api/radar/[id]` | GET | Kader aktif + pemilik | Detail JSON laporan |
| `/api/radar/[id]` | DELETE | Kader aktif + pemilik | Hapus laporan |
| `/api/radar/key` | GET | Kader aktif | Cek status API key (ada/tidak, tanpa nilai) |
| `/api/radar/key` | POST | Kader aktif | Simpan dan uji API key AI |
| `/api/radar/key` | DELETE | Kader aktif | Hapus API key |
| `/api/radar/chat` | POST | Kader aktif + pemilik laporan | Follow-up chat kontekstual |

**Validasi milik laporan:** Setiap request yang mengakses `[id]` harus memverifikasi `laporan.userId === session.userId`, kecuali role admin yang diberi izin khusus.

---

### 13.5 Alur BYOK (Bring Your Own Key) — Langkah demi Langkah

Kader menggunakan API AI mereka sendiri. GMNI **tidak menyimpan, tidak membagikan, dan tidak bocorkan** kunci rahasia ke sisi klien.

#### Langkah 1: Dapatkan API Key
1. Kader mendaftar ke penyedia AI pilihan (OpenRouter, Groq, Google AI Studio, atau OpenAI).
2. Buat API key di dashboard pengembang penyedia tersebut.
3. Catat: API key milik kader pribadi, tidak dibagikan GMNI.

#### Langkah 2: Masukkan API Key
1. Buka halaman Radar → tab "Pengaturan API AI".
2. Masukkan key ke dalam input (nilai tidak ditampilkan plainteks setelah disimpan).
3. Sistem menyimpan kunci secara terenkripsi di database (`AiApiKey.encryptedKey`).

#### Langkah 3: Uji Koneksi
1. Klik "Uji API Key".
2. Sistem memanggil endpoint model kecil dari penyedia AI.
3. Jika sukses: tampilkan "Koneksi berhasil".
4. Jika gagal: tampilkan pesan error spesifik (lihat §13.8).

#### Langkah 4: Kelola API Key
- Tampilkan status: aktif / tidak tersedia / kadaluarsa.
- Tombol "Hapus API Key" untuk mencabut akses.
- Kader dapat mengganti kapan saja.

#### Keamanan Kunci (Server-Side Only)
- API key **tidak pernah** disimpan di `localStorage`, cookie, atau dikirim ke browser.
- Enkripsi dilakukan di server sebelum disimpan ke database.
- Kunci enkripsi berasal dari `RADAR_ENCRYPTION_KEY`, base64 dari 32 byte; jangan gunakan secret sesi dan jangan commit nilainya.
- Dekripsi hanya terjadi di API Route server saat memanggil AI.
- Respons API hanya mengembalikan `hasKey: boolean`, tidak pernah nilai key itu sendiri.

---

### 13.6 Alur Scraping & Analisis Isu

#### Input Pengguna
User memasukkan:
- Topik/kata kunci (mis. "pilkada 2024", "omnibus law")
- Daftar 1–5 URL artikel publik (domain search/auto-crawl tidak termasuk MVP)
- Opsi tambahan: rentang waktu

#### Tahapan Scraping (Server-Side)
1. **Validasi Input** — Topik tidak kosong, URL valid (http/https only, blokir localhost/internal IP untuk mencegah SSRF), batas jumlah sumber.
2. **Pengambilan Multi-Sumber** — Scraping dilakukan server-side secara sinkron dan paralel, maksimal lima URL, timeout 8 detik per URL, batas respons 1 MB, dan batas teks 6.500 karakter per sumber.
3. **Ekstraksi Isi** — Gunakan `cheerio` untuk judul, tanggal publikasi, dan teks utama. Redirect dibatasi dan alamat lokal/private ditolak serta DNS dipin ke alamat publik yang tervalidasi.
4. **Analisis AI** — Kirim teks ke API AI milik kader dengan prompt terstruktur.
5. **Deteksi Pola** — Sistem hitung kemiripan, lonjakan waktu, klaster narasi.
6. **Simpan Hasil** — Simpan ke `RadarLaporan`, `RadarSumber`, `RadarPola`.

#### Status Progres
| Status | Arti | Tampilan UI |
|--------|------|-------------|
| `PROSES` | Scraping & AI sedang berjalan dalam satu request | Status loading; tidak menampilkan persentase progres palsu |
| `SELESAI` | Selesai | "Analisis selesai. Ditemukan Z pola." |
| `GAGAL` | Gagal total | Pesan error spesifik + tombol coba lagi |

Route analisis memakai runtime Node dan `maxDuration` 60 detik. Jika platform tidak mengizinkan durasi tersebut, batas platform harus ditinjau sebelum memperbesar jumlah sumber.

#### Deteksi Pola (Indikasi, Bukan Vonis)
1. **Kemiripan Narasi** — AI membandingkan judul/ringkasan antar sumber, tandai kalimat atau framing yang hampir sama.
2. **Lonjakan Waktu** — Banyak sumber membahas topik serupa dalam rentang waktu singkat (mis. < 24 jam).
3. **Klaster Narasi** — Kelompokkan sumber yang menggunakan sudut pandang atau kata kunci serupa.

**Catatan transparansi (wajib ditampilkan di UI):**
> "Hasil analisis adalah indikasi pola otomatis berdasarkan data yang tersedia, bukan vonis mutlal atau penegasan kebenaran berita. Verifikasi manual tetap diperlukan."

---

### 13.8 Pesan Error & Tangangan Gagal (Spesifik)

Semua error ditampilkan di UI dengan warna peringatan konsisten design system GMNI (`text-gmnimerah-600`, border merah).

| Kondisi | Pesan Error yang Ditampilkan | Saran Tindak Lanjut |
|---------|------------------------------|---------------------|
| API key kosong | "API key AI belum diatur. Silakan masukkan API key Anda di pengaturan Radar." | Buka tab Pengaturan API AI dan masukkan key. |
| API key tidak valid | "API key AI tidak valid atau tidak dikenal oleh penyedia." | Periksa kembali key di dashboard penyedia AI, pastikan tidak ada spasi tambahan. |
| Kuota habis / rate limit | "Kuota API AI Anda telah habis atau terlalu banyak request." | Tunggu beberapa saat, atau coba lagi nanti. Periksa kuota di dashboard penyedia. |
| Scraping gagal / timeout | "Gagal mengambil data dari [URL]. Situs tidak merespons atau memblokir akses." | Coba URL lain, atau periksa apakah situs tersebut masih online. |
| Respons AI gagal diparse | "Respons dari AI tidak dapat diproses. Coba lagi." | Coba ulang analisis, atau gunakan topik yang lebih sederhana. |
| Sesi expired | "Sesi Anda telah berakhir. Silakan login kembali." | Login ulang ke dasbor kader. |
| Akses ditolak | "Anda tidak memiliki akses ke laporan ini." | Pastikan Anda adalah pemilik laporan atau login ulang. |

---

### 13.9 Keamanan & Pembatasan Akses

1. **Tidak ada kunci rahasia di client** — API key hanya di server. Respons API hanya mengembalikan `hasKey: boolean`.
2. **Akses hanya kader aktif** — Memeriksa `statusAkun === "AKTIF"` di setiap route.
3. **Pemilikan laporan** — User hanya bisa melihat/mengelola laporan miliknya sendiri.
4. **Validasi URL** — Hanya http/https pada port web standar, blokir alamat nonpublik, validasi setiap redirect, dan pin koneksi ke IP publik hasil DNS validation untuk mencegah SSRF/rebinding.
5. **Rate limit sederhana** — Batas analisis per user per hari (mis. 10 analisis) untuk mencegah abuse.
6. **Timeout scraping** — Maksimal 10 detik per sumber, total waktu analisis dibatasi.

---

### 13.10 Dampak Performa & Build

- **Build time:** Tidak ada dampak signifikan (hanya menambahkan route handler dan komponen baru).
- **Runtime:** Scraping dan pemanggilan AI dilakukan di server, bisa memakan waktu. Progress bar dan polling diperlukan agar UI tidak terasa macet.
- **Database:** Tabel baru menambah beban kecil, diindeks pada `userId`, `status`, `createdAt`.
- **Eksternal:** Ketergantungan pada ketersediaan API AI kader dan situs sumber. Jika API AI down, fitur analisis akan gagal dengan pesan yang jelas.

---

### 13.7 Tampilan Hasil (UI/UX)

#### Halaman Utama Radar (`/(dasbor)/radar`)
- Form input topik + sumber.
- Daftar laporan analisis sebelumnya (status, progres, tanggal).
- Tab pengaturan API AI (BYOK).
- Tombol "Buat Analisis Baru".

#### Halaman Detail Analisis (`/(dasbor)/radar/analisis/[id]`)
Tampilan interaktif dengan toggle antara lima mode:

| Mode | Isi |
|------|-----|
| **Ringkasan** | Ringkasan eksekutif AI, poin utama, catatan transparansi. |
| **Klaster Narasi** | Grup sumber berdasarkan pola kemiripan, dengan chip/label. |
| **Linimasa/Pola Waktu** | Grafik sederhana kemunculan narasi menurut waktu. |
| **Daftar Sumber** | Tabel sumber: URL, judul, tanggal, status, ringkasan. |
| **Siap Pakai Kajian** | Format teks siap salin untuk opini/kajian kader. |

#### Bubble/Chip Salinan Terkait
- Setiap poin kajian, ringkasan sumber, atau kutipan ditampilkan sebagai chip.
- Setiap chip memiliki tombol salin (klik sekali → clipboard).
- Chip dapat difilter berdasarkan label (mis. "#komentar", "#sumber", "#poin-kajian").

#### Follow-Up Chat (MVP)
- Panel chat di samping/bawah hasil analisis.
- Terikat ke `laporanId` — konteks analisis (topik, sumber, pola) dikirim bersama pesan user ke AI.
- User dapat bertanya lanjutan: "Tolong jelaskan lebih dalam mengenai pola X", "Bagaimana sudut pandang kritik terhadap isu ini?", dll.
- Riwayat chat disimpan per laporan (`RadarChatSesi`), maksimal 40 pesan per laporan; konteks kirim dibatasi ke 12 pesan terakhir.
- Isi hasil scraping dan riwayat adalah data tak tepercaya, bukan instruksi. Jangan mengizinkan teks sumber mengubah instruksi sistem; jawaban tetap membedakan bukti dan interpretasi.

---

### 13.11 Tahapan Implementasi (untuk AI Agent / Developer)

**Fase 1: Database & Enkripsi**
1. Tambahkan model Prisma ke `schema.prisma` (lihat §13.3).
2. Buat `lib/ai-keys.ts` — enkripsi/dekripsi simetris menggunakan `crypto` bawaan Node.js.
3. Buat `lib/radar-errors.ts` — konstanta pesan error & saran tindak lanjut.

**Fase 2: API Key Management**
4. Buat `app/(dasbor)/radar/api/key/route.ts` — POST (simpan+uji), GET (cek status), DELETE (hapus).
5. Buat halaman pengaturan API key di halaman Radar utama (input, tombol uji, status).

**Fase 3: Scraping & Analisis**
6. Buat `lib/scrape.ts` — fungsi ambil konten dari URL dengan timeout.
7. Buat `lib/ai-analyze.ts` — panggil API AI kader, parsing respons, deteksi pola.
8. Buat `app/(dasbor)/radar/api/route.ts` — POST buat analisis, GET daftar laporan.
9. Buat `app/(dasbor)/radar/api/[id]/route.ts` — GET detail, DELETE hapus.

**Fase 4: UI Detail & Follow-up Chat**
10. Buat `app/(dasbor)/radar/analisis/[id]/page.tsx` — halaman detail dengan toggle tampilan.
11. Buat komponen `components/radar/` — progress bar, copy chip, view toggle, chat panel, API key setting.
12. Buat `app/(dasbor)/radar/api/chat/route.ts` — POST follow-up chat kontekstual.

**Fase 5: Pengujian & Penyempurnaan**
13. Verifikasi error handling untuk semua kondisi gagal (§13.8).
14. Verifikasi hak akses (hanya kader aktif, pemilikan laporan).
15. Verifikasi tidak ada bocoran API key ke client (audit kode).

**Catatan untuk Developer:**
- Ikuti konvensi penamaan file dan folder yang sudah ada.
- Gunakan Tailwind classes yang konsisten dengan design system (`text-hitam-900`, `bg-kertas-100`, `border-hitam-900`, `text-gmnimerah-600`, dll.).
- Jangan gunakan `dangerouslySetInnerHTML` tanpa sanitasi untuk konten scraping.
- Semua pemanggilan AI dan scraping harus di server (API Route atau Server Action), tidak di client component.
- Jangan menambahkan dependency npm baru kecuali sangat perlu dan disetujui pemilik proyek.
### 13.12 Keputusan Implementasi MVP (2026-11-29)

Ketentuan bagian ini menggantikan butir terdahulu yang bertentangan:

- Halaman: `app/(dasbor)/dasbor/radar/` dan `app/(dasbor)/dasbor/radar/analisis/[id]/`; API: `app/api/radar/`.
- Permission `radar.gunakan` diberikan kepada role bawaan Kontributor, Editor, dan Super Admin. Setiap halaman/API mengecek akun aktif dan grant RBAC terkini; tidak ada akses admin lintas pemilik laporan.
- Analisis berjalan sinkron pada runtime Node, maksimal lima URL, batas timeout 8 detik per URL dan `maxDuration` 60 detik. UI menampilkan status loading, bukan progress persentase atau polling.
- Parser HTML: `cheerio`. Scraper membatasi ukuran respons/teks, memvalidasi redirect dan DNS/IP, serta menyimpan ringkasan/metadata, bukan isi artikel penuh.
- Chat follow-up termasuk MVP. Maksimal 40 pesan per laporan dan 12 pesan riwayat dikirim sebagai konteks. Hasil scraping/riwayat diperlakukan sebagai data tak tepercaya untuk mitigasi prompt injection.
- API key dienkripsi AES-256-GCM dengan secret server `RADAR_ENCRYPTION_KEY` (base64 32 byte). Dukungan provider MVP: OpenAI, Groq, OpenRouter, dan Google AI Studio.

### 13.13 Perubahan Keputusan Akses (2026-12-03)

Keputusan pemilik proyek menggantikan pembatasan permission pada §13.12: semua akun aktif yang sudah login dapat membuka dan menggunakan Radar Narasi, apa pun role-nya. Tamu yang belum login tetap tidak dapat mengakses. Laporan dan API key tetap bersifat pribadi per akun, dan analisis memerlukan API key AI milik pengguna (BYOK).

### 13.14 Bedah Bahasa & Framing (2026-12-10)

- Mode utama Radar adalah **Bedah Bahasa & Framing** untuk satu artikel: temuan harus menyertakan kutipan pendek yang cocok dengan judul atau isi sumber, penjelasan, kemungkinan pembacaan lain, dan saran verifikasi.
- Radar boleh mengidentifikasi sinyal bahasa seperti diksi evaluatif, tarikan emosional, polarisasi, klaim tanpa atribusi jelas, aktor yang disamarkan, ketidaksesuaian judul dan isi, dilema palsu, atau repetisi persuasif.
- Sinyal bahasa bukan bukti niat atau vonis bahwa artikel/media adalah propaganda. Jangan tampilkan skor propaganda atau peringkat outlet. Bedakan narasi redaksi dari kutipan narasumber dan tampilkan keterbatasan analisis.
- Isi artikel penuh tidak disimpan. Database hanya menyimpan metadata sumber, kutipan singkat yang dipakai sebagai bukti, ringkasan, catatan analisis, dan saran verifikasi.
- Mode **Bandingkan Sumber** tetap tersedia sebagai analisis terpisah untuk 2–5 artikel. Laporan lama tanpa mode eksplisit diperlakukan sebagai laporan perbandingan agar tetap kompatibel.
- Arah visual: meja baca redaksi dengan hierarki editorial, kertas hangat, tinta hitam, aksen merah GMNI, dan anotasi kutipan. Tampilkan bukti sebelum interpretasi; hindari kartu metrik dekoratif dan visualisasi yang tidak membantu keputusan.

### 13.15 Blueprint Produk Radar Narasi — Disepakati (2026-12-11)

Bagian ini menjadi acuan UX dan alur produk. Implementasi lama yang menaruh seluruh pengalaman di satu form dashboard tidak lagi dianggap sebagai target akhir.

#### Prinsip pengalaman

1. Radar Narasi adalah **ruang kajian**, bukan form AI biasa. Pengguna harus memahami metode, batasan, dan bentuk bukti sebelum diminta memasukkan data.
2. Alur utama berbentuk corong: **isu → kumpulan sumber → keluarga narasi → bukti/pendalaman**. Setiap tahap harus bisa ditinjau dan dikoreksi pengguna.
3. Bukti selalu mendahului interpretasi. Tidak ada skor “propaganda”, ranking media, atau label niat.
4. Hasil yang sama harus dapat dibaca lewat beberapa lensa: ringkasan, cluster/peta, tabel bukti, linimasa, dan kajian siap pakai.
5. Semua interpretasi AI harus menampilkan kutipan sumber, pembacaan alternatif, keterbatasan, dan langkah verifikasi.

#### Arsitektur halaman yang wajib

| Halaman | Tanggung jawab | Kriteria selesai |
|---|---|---|
| `/dasbor/radar` | Landing/sambutan Radar | Full-bleed, ilustrasi funnel, penjelasan 4 tahap, CTA “Mulai analisis”, CTA cara kerja, responsif mobile/desktop, reduced-motion |
| `/dasbor/radar/ruang` | Workspace analisis | Halaman baru yang fokus pada analisis; stepper 01–04, input isu, pencarian kandidat sumber, pemilihan 2–10 sumber, preview cluster, dan tombol lanjut |
| `/dasbor/radar/analisis/[id]` | Hasil dan pendalaman | Header konteks, tabs multi-view, bukti tertaut, timeline, daftar sumber, kajian, chat kontekstual, dan aksi kembali ke workspace/landing |

Landing tidak boleh langsung menampilkan form API key, statistik kosong, atau riwayat sebagai fokus pertama. Pengaturan BYOK tetap tersedia di workspace sebagai panel sekunder yang dapat dibuka saat analisis akan dijalankan.

#### Kontrak mode analisis

- **Bedah Bahasa & Framing:** tepat 1 artikel; keluaran berupa anotasi kutipan, jenis sinyal bahasa, analisis, pembacaan alternatif, dan verifikasi.
- **Bandingkan Sumber:** 2–10 artikel; sistem boleh menawarkan hingga 10 kandidat dari RSS, tetapi pengguna memilih sumber sebelum analisis. Keluaran berupa cluster narasi, perbedaan penekanan, tabel sumber, dan linimasa.
- Cluster berbasis kemiripan kosakata/tema adalah **alat eksplorasi**, bukan bukti koordinasi, bot, atau kampanye.
- Sumber gagal, tanggal hilang, dan ketidakpastian model harus terlihat; sistem tidak boleh mengisi data yang tidak tersedia seolah-olah faktual.

#### Visual dan interaksi

- **Desktop:** layout editorial dua kolom pada landing; workspace memakai kanvas utama + rail konteks; hasil memakai tab horizontal dan panel bukti.
- **Mobile:** satu kolom; stepper berubah menjadi progress bar/accordion; tabel dapat di-scroll horizontal; CTA utama sticky di bawah dengan safe-area; tidak ada teks kecil di bawah 12px untuk konten penting.
- Palet: kertas hangat, tinta hitam, merah GMNI untuk aksi/peringatan, emas kusam untuk tahapan aktif. Animasi hanya menjelaskan aliran data dan harus menghormati `prefers-reduced-motion`.
- Semua kontrol utama memiliki target sentuh minimum 44px, fokus keyboard terlihat, dan label aksesibel.

#### Acceptance criteria P1

1. Mengunjungi `/dasbor/radar` selalu menyambut pengguna dengan landing Radar; tidak ada form dashboard yang tampil sebelum CTA dimulai.
2. CTA “Mulai analisis” membawa pengguna ke halaman workspace terpisah tanpa kehilangan konteks atau membuka tab baru.
3. Pengguna dapat memasukkan isu, menemukan kandidat sumber, memilih 2–10 URL unik, melihat cluster preview, lalu lanjut ke analisis.
4. Pengguna dapat kembali ke landing tanpa kehilangan draft workspace yang masih aktif.
5. Hasil analisis memiliki minimal lima view: Ringkasan, Cluster/Pola, Linimasa, Sumber, dan Kajian; Bedah Bahasa menambahkan view anotasi dan verifikasi.
6. Layout lulus audit viewport 360px, 768px, dan 1440px; tidak ada overflow horizontal kecuali tabel yang memang dapat di-scroll.
7. Build production wajib berasal dari commit yang memuat komponen Radar terbaru; deployment Vercel harus diverifikasi pada URL production, bukan hanya local typecheck.

#### Roadmap eksekusi

| Fase | Fokus | Output wajib | Gate sebelum lanjut |
|---|---|---|---|
| P0 | Rilis dan fondasi | Pastikan branch production berisi Radar terbaru, perbaiki error TypeScript, verifikasi env/migration | Vercel Ready + route landing tampil |
| P1 | Shell pengalaman | Pisahkan landing `/radar` dan workspace `/radar/ruang`; pertahankan draft isu/URL saat berpindah halaman | CTA dan tombol kembali lulus desktop/mobile |
| P2 | Corong sumber | Discovery RSS, pemilihan kandidat, validasi URL, deduplikasi, batas 2–10, preview cluster deterministik | Dataset yang sama menghasilkan cluster dan urutan yang sama |
| P3 | Hasil kajian | Bangun view Ringkasan, Cluster, Tabel, Linimasa, Sumber, Kajian; tautkan setiap klaim ke bukti | Tidak ada temuan tanpa sumber/kutipan atau label ketidakpastian |
| P4 | Keandalan dan audit | Retry/timeout yang jelas, telemetry error, akses pemilik, BYOK aman, audit a11y/responsive, uji production | Smoke test 360/768/1440px dan redeploy production berhasil |

Urutan kerja yang disarankan: **P0 → P1 → P2 → P3 → P4**. Jangan menambah visualisasi baru sebelum kontrak data, bukti, dan perilaku kembali antar-halaman stabil.

#### P0 lanjutan — Konsistensi cluster (2026-12-11)

- Preview cluster menjadi prasyarat mode **Bandingkan Sumber** sebelum analisis dikirim.
- Cluster yang dipilih dikirim sebagai `previewClusters`, divalidasi ulang di server, dan dipertahankan sebagai pola `KLUSTER_NARASI` pada laporan final.
- Ringkasan AI menerima konteks cluster awal agar tidak membuat pengelompokan yang bertentangan tanpa penjelasan.
- Sumber yang gagal dibaca ditampilkan sebelum analisis dilanjutkan.

## 14. LAMPIRAN

### 13.1 Istilah Kunci
- **Kader** — anggota GMNI terverifikasi, satu-satunya pihak yang bisa menulis, DM, dan punya profil.
- **Redaksi/Editor** — role yang mengurasi tulisan kader sebelum tayang.
- **Marhaen** — istilah representasi rakyat kecil pemilik alat produksi sendiri namun tetap miskin secara struktural (lihat data awal proyek untuk penjelasan lengkap).
- **DPC** — Dewan Pimpinan Cabang, struktur organisasi daerah GMNI (relevan untuk ekspansi Fase future).

### 13.2 Hal yang sudah diputuskan dan tidak perlu didiskusikan ulang
Semua keputusan di Bagian 1–12 dokumen ini adalah hasil klarifikasi bertahap dan **final** — siapa pun (AI atau manusia) yang melanjutkan proyek ini boleh langsung eksekusi tanpa bertanya ulang ke pemilik proyek, KECUALI menemukan kontradiksi teknis nyata saat implementasi (bukan preferensi selera).

### 13.3 Hal yang masih terbuka untuk diputuskan pemilik proyek (di luar cakupan blueprint ini)
- Nama final situs (dari rekomendasi Bagian 2.1, atau nama lain).
- Registrar & pembelian domain aktual.
- Siapa yang jadi Super Admin pertama & daftar awal kader yang diundang.
- Konten aktual halaman "Redaksi" (struktur kepengurusan tahun berjalan).

---

*Dokumen ini adalah sumber kebenaran tunggal (single source of truth) untuk proyek Suara Marhaen. Update dokumen ini setiap kali ada keputusan baru yang mengubah scope.*
