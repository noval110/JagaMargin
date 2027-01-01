# Spesifikasi layar JagaMargin

Sumber: "Rancangan layar JagaMargin" dan "Gambaran layar JagaMargin" (mockup), 25 Des 2026. Gaya visual diperbarui 26 Des 2026 ke arah "A · Poles": identitas mockup tetap (kuning, hitam, Barlow Condensed), dengan header gelap, latar hangat, dan hierarki yang menonjolkan produk rugi.
Dokumen ini satu-satunya acuan tampilan. Teks dalam tanda kutip ditulis persis.
Bahasa antarmuka: Indonesia, menyapa seller dengan "kamu".

## 1. Prinsip produk

- JagaMargin menunjukkan produk yang bakal rugi saat biaya marketplace berubah, lalu menyiapkan harga baru untuk disetujui seller.
- AI hanya mengusulkan. Harga di toko tidak berubah sebelum seller menekan **Setujui**.
- Mengembalikan harga lama juga lewat persetujuan.
- Seller tetap boleh menyetujui harga yang masih rugi. Tampilkan peringatan, jangan dikunci.

## 2. Rumus dan data contoh

`untung = harga − modal×isiPaket − potongan − biayaTetap`
`potongan = min(persen × harga, batasMaksimal)`, dibulatkan ke rupiah terdekat. Tanpa batas kalau `batasMaksimal` null.

Toko contoh "Toko Contoh". Pengumuman Marketplace A: kategori Fashion naik dari 8% ke 15%, biaya proses Rp1.250, diumumkan 1 Oktober 2026, berlaku 1 Januari 2027. Jeda 92 hari, memenuhi tiga bulan.

| Produk | Harga | Modal | Terjual | Untung 8% | Untung 15% | Usulan AI |
|---|---|---|---|---|---|---|
| Celana chino | 95.000 | 82.000 | 41 | 4.150 | −2.500 | Naik ke Rp102.000, untung Rp3.450 |
| Kaus kaki | 12.000 | 9.500 | 126 | 290 | −550 | Paket isi 3 seharga Rp36.000, untung Rp850 |
| Kaos polos katun | 30.000 | 24.500 | 88 | 1.850 | −250 | Naik ke Rp33.000, untung Rp2.300 |
| Kemeja flanel | 120.000 | 98.000 | 17 | 11.150 | 2.750 | Tidak ada, masih untung |
| Topi kanvas | 45.000 | 30.000 | 23 | 10.150 | 7.000 | Tidak ada, masih untung |

Produk lain (non-Fashion) yang terlihat di mockup: Botol minum 600 ml (Rumah tangga, 48.000, modal 33.000, terjual 35), Sabun cuci muka (Kecantikan, 35.000, 24.000, 52), Buku catatan A5 (Alat tulis, 18.000, 11.500, 64). Total toko contoh 20 produk; kategori yang ada: Fashion, Rumah tangga, Kecantikan, Alat tulis.

Pengumuman kedua yang sudah pernah dibaca: Marketplace B, "Alat tulis turun ke 5%", berlaku 1 November 2026, status "Tidak ada produk rugi".

## 3. Gaya visual

Meniru label harga kuning di toko: warna tegas, angka besar. Kartu putih radius 12px dengan border tipis hangat; tombol dan input radius 8px. Semua angka tabular (`font-variant-numeric: tabular-nums`). Token ada di `src/app/globals.css`.

| Token | Warna | Dipakai untuk |
|---|---|---|
| kuning | `#FFD21F` | potongan marketplace, menu aktif, label harga baru, latar hero dan banner |
| abu | `#A9AFBA` | biaya proses |
| biru | `#1F4FD8` | untung (teks "untung RpX" juga biru) |
| merah | `#B42318` + garis miring (`#D9473B`) | rugi (teks "rugi RpX" juga merah); garis miring supaya terbaca tanpa warna |
| hitam | `#17191F` | teks, tombol utama, header aplikasi, panel langkah AI, footer gelap |
| latar halaman | `#F4F3EE` | latar area aplikasi (hangat) |
| latar kaki kartu | `#FAF9F5` | baris aksi di bawah kartu |
| garis | `#E4E2DA` | border kartu/tabel |
| teks redup | `#5E5B52` (lebih gelap `#4A473F` untuk paragraf) | teks sekunder |
| teks di latar hitam | `#D6D3C8` | menu tidak aktif, nama fungsi AI |
| merah muda | `#FBE5DF` | kotak peringatan/error (teks `#7A1F0A`) |
| biru muda | `#E6ECFB` | kotak info (teks `#1A2F6B`) |

Font: **Barlow Condensed** (700) untuk judul dan angka besar; **Plus Jakarta Sans** untuk teks biasa; **JetBrains Mono** untuk nama fungsi AI (`simpan_tarif`) dan label kecil berhuruf kapital (misalnya label kolom di Periksa). Pakai `next/font/google`.

Tombol: utama = latar hitam, teks putih; sekunder = latar putih, border hitam 1.5px, teks hitam; di latar gelap tombol utama berwarna kuning dengan teks hitam. Tinggi tombol minimal 48px, teks semibold.

Format: rupiah "Rp1.850" (titik ribuan, tanpa spasi); negatif ditulis "rugi Rp2.500", positif "untung Rp4.150". Tanggal "1 Januari 2027". Waktu riwayat "25 Des 19.42" (WIB).

### 3.1 BatangUntung (komponen khas)

Satu batang horizontal per produk. Panjang sampai garis hitam = harga − modal (sisa harga setelah modal). Batang diisi berurutan: potongan marketplace (kuning), biaya proses (abu), lalu sisa = untung (biru). Garis hitam vertikal tebal (3px, sedikit lebih tinggi dari batang) adalah batas. Kalau potongan + biaya proses melebihi batas, bagian yang melewati garis digambar merah bergaris miring (repeating-linear-gradient 45°) = rugi.

Di daftar beberapa produk, garis hitam selalu di posisi horizontal yang sama (sekitar 80% lebar), sehingga semua batang sejajar; skala per baris. Bagian rugi boleh menjulur sampai lebar penuh (potong kalau lebih). Label di kanan atas batang: "rugi Rp2.500" (merah) atau "untung Rp7.000" (biru); nama produk di kiri atas.

Legenda yang selalu menyertai: kotak kuning "Potongan marketplace", abu "Biaya proses", biru "Untung", merah bergaris "Rugi".

Batang harus punya teks alternatif untuk pembaca layar, misalnya "Celana chino: potongan Rp14.250, biaya proses Rp1.250, rugi Rp2.500".

### 3.2 Logo

Ikon label harga hitam (persegi dengan sudut kanan atas terpotong, garis kuning pendek di dalamnya) + teks "JagaMargin" Barlow Condensed tebal.

### 3.3 Foto produk

Foto produk asli (bebas lisensi, dari Wikimedia Commons; sumber dan lisensi tiap foto di README) di `public/produk/<kunci>.jpg`, dipotong memenuhi kotak abu muda hangat `#ECEAE3` (`object-cover`): kecil 52px, sedang 72px, besar 4:3 selebar kartu. Kunci foto disimpan di `produk.gambar` (misal `celana`, `kotakmakan`). Produk tanpa foto atau dengan kunci yang tidak dikenal: kotak abu dengan huruf awal nama.

## 4. Kerangka aplikasi

Header gelap (latar hitam): logo versi terang (label kuning, teks putih) di kiri, menu "Ringkasan", "Produk", "Pengumuman", "Usulan", "Toko"; menu tidak aktif teks `#D6D3C8`, menu aktif berlatar kuning dengan teks hitam. Menu "Usulan" diberi badge angka jumlah usulan menunggu (disembunyikan kalau 0; pembaca layar mendengar ", N usulan menunggu"). Nama toko ("Toko Contoh") di kanan, dengan tautan "Keluar". Di HP (≤640px) menu pindah ke baris kedua di bawah logo, bisa digeser horizontal, dan menu aktif digeser otomatis supaya terlihat.

Lebar konten maksimum ~1180px, padding 48px desktop / 20px HP. Latar halaman hangat `#F4F3EE`. Judul halaman Barlow Condensed ~56px, subjudul teks redup.

Rute:

| Rute | Layar | Akses |
|---|---|---|
| `/` | Landing | publik |
| `/masuk` | Masuk | publik |
| `/ringkasan` | Ringkasan | login |
| `/produk` | Produk | login |
| `/pengumuman` | Tempel pengumuman | login |
| `/pengumuman/[id]/periksa` | Periksa bacaan AI | login |
| `/pengumuman/[id]/hitung` | AI menghitung | login |
| `/usulan` | Usulan dan persetujuan | login |
| `/toko` | Toko simulasi dan riwayat | login |

Halaman login yang dibuka tanpa sesi diarahkan ke `/masuk`.

## 5. Layar

### 5.1 Landing `/`

Nav gelap seperti header aplikasi: logo terang kiri; kanan "Cara kerja" (ke #cara-kerja) dan "Masuk" (tombol bergaris kuning). Hero latar kuning penuh lebar di bawahnya, kartu slider berbayangan hitam tegas.
- Judul (Barlow ~72px): "Biaya marketplace naik." baris baru "Untungmu jangan ikut habis."
- Paragraf: "JagaMargin membaca pengumuman biaya, menemukan produk yang bakal rugi, lalu menyiapkan harga baru untuk kamu setujui."
- Tombol hitam "Coba demo" + teks kecil "Tanpa mendaftar, pakai toko contoh."
- Kartu kanan (putih, border hitam 1.5px): ikon kaos, "Kaos polos katun", "Rp30.000" besar, "Modal Rp24.500, biaya proses Rp1.250". Label "Geser potongan marketplace" dan nilai "8%" di kanan. Slider 5–18% (langkah 1, awal 8). BatangUntung tunggal + legenda. Garis pemisah. "Untung tiap pesanan" dan angka besar biru "Rp1.850"; saat rugi menjadi merah "rugi RpX" (misal 18% = rugi Rp1.150). Kaos jadi rugi di atas ±14%.

Bagian "Dari pengumuman sampai harga baru, tiga langkah" (latar abu), id `cara-kerja`, tiga kartu:
1. Kartu teks "Mulai 1 Januari 2027, biaya administrasi kategori Fashion berubah dari 8% menjadi 15%." dengan sorotan kuning di "1 Januari 2027", "Fashion", "8%", "15%". Judul "1. Tempel pengumumannya", teks "AI mengambil tarif, kategori, dan tanggal berlaku. Kamu memeriksa hasilnya."
2. Tiga BatangUntung mini: Celana chino rugi Rp2.500, Kaos polos katun rugi Rp250, Topi kanvas untung Rp7.000. Judul "2. Lihat produk yang rugi", teks "Garis hitam adalah batas untungmu. Kalau biaya melewatinya, produk itu rugi."
3. Ikon celana, "Celana chino", "Rp95.000" dicoret + "Rp102.000" besar, tombol "Tolak" (sekunder) dan "Setujui" (utama) — hanya hiasan. Judul "3. Setujui harga barunya", teks "AI menjelaskan alasan tiap usulan. Kamu boleh mengubah atau menolaknya."

Bagian gelap (hitam): kiri judul "AI mengusulkan." (putih) + "Kamu yang memutuskan." (kuning). Kanan: "AI tidak punya akses untuk mengubah harga. Harga di toko baru berganti setelah kamu menekan Setujui." dan "Setiap langkah AI dan setiap perubahan harga tercatat. Kalau penjualan turun, kamu bisa mengajukan harga lama lagi." Tombol kuning "Coba demo".

Footer abu: kiri "JagaMargin, karya untuk Tech League 2026", kanan "Semua toko, produk, dan angka di halaman ini contoh."

HP 390px: satu kolom, nav hanya "Masuk", judul ~44px, kartu slider di bawah tombol.

"Coba demo" di mana pun = membuat toko demo dan sesi, lalu ke `/ringkasan`.

### 5.2 Masuk `/masuk`

Dua kolom. Kiri kuning: logo di atas; judul besar "Tahu lebih dulu sebelum rugi."; di bawah, kartu putih berisi 2 BatangUntung: Celana chino rugi Rp2.500, Topi kanvas untung Rp7.000.
Kanan latar hangat dengan kartu form putih: judul "Masuk ke tokomu"; field "Email" (placeholder "nama@toko.com"), "Kata sandi"; tombol hitam penuh "Masuk"; garis; "Belum punya akun? Lihat dulu dengan toko contoh."; tombol sekunder penuh "Coba demo".
Error login: kotak merah muda "Email atau kata sandi salah." Field kosong: pesan di bawah field.
HP: kolom kuning diringkas jadi pita atas (logo + judul), form di bawah.

### 5.3 Ringkasan `/ringkasan`

Banner kuning terbagi dua. Kiri: judul besar "3 produk bakal rugi" baris baru "mulai 1 Januari 2027"; teks "Marketplace A menaikkan potongan kategori Fashion dari 8% menjadi 15%."; tombol hitam "Periksa pengumuman" (ke periksa pengumuman itu, atau ke `/usulan` kalau sudah dihitung). Kanan: blok hitam dengan angka besar kuning "7" + "hari lagi" (dihitung dari hari ini WIB ke tanggal berlaku).
Sesudah tanggal berlaku: "N produk rugi sejak 1 Januari 2027" dan blok hari disembunyikan (juga disembunyikan kalau tanggal berlaku tidak diketahui). Kalau 0 produk rugi: "Semua produk masih untung". Kalau belum ada pengumuman: banner "Belum ada pengumuman biaya" + tombol "Tempel pengumuman".

Di bawah banner, strip tiga angka (kartu putih): "5 dari 20" / "produk terdampak"; "3" merah / "produk bakal rugi" (sesudah tanggal berlaku "produk rugi"); "3" / "usulan menunggu". Tidak ada angka total rugi rupiah, karena butuh asumsi periode penjualan.

Bagian "Untung per pesanan, kategori Fashion": teks "5 dari 20 produk terdampak. Garis hitam adalah batas untung." Legenda kanan.
- Produk yang rugi dengan tarif baru tampil lebih dulu sebagai kartu (3 kolom desktop, 1 kolom HP) dengan garis merah di atas: ikon, nama, harga; "Sekarang" + "untung Rp4.150" (biru) di samping "Mulai 1 Januari" + "rugi Rp2.500" besar (merah); BatangUntung tarif baru; di bawahnya usulannya: judul usulan (tautan ke `/usulan`) dan "Harga baru Rp102.000, untung Rp3.450", atau label "Disetujui"/"Ditolak" + harga final. Usulan hanya ditampilkan kalau berasal dari pengumuman yang sama; usulan "kembalikan" tidak ditampilkan di sini.
- Produk yang masih untung di tabel di bawahnya: kolom "Produk" (ikon + nama), "Harga", "Sekarang" ("untung Rp11.150" biru), "Mulai 1 Januari" (label + BatangUntung dengan tarif baru). Di HP tabel menjadi daftar kartu.

Sumber data: pengumuman terbaru yang tarifnya sudah tersimpan.

### 5.4 Produk `/produk`

Judul "Produk di tokomu"; subjudul "Isi modal tiap produk supaya untungnya bisa dihitung. Hanya kamu yang bisa melihat angka modal."
Filter tombol: "Semua" (aktif = latar hitam) lalu tiap kategori. Tabel: "Produk" (ikon + nama), "Kategori", "Harga", "Modal", "Terjual". Paket ditulis "Kaus kaki (paket isi 3)". Produk berhenti dijual diberi label "Berhenti dijual".
Kartu kanan "Tambah produk": "Nama produk" (placeholder "Misalnya jaket hoodie"), "Kategori" (select), "Harga jual (Rp)", "Modal (Rp)", tombol hitam "Simpan produk". Validasi: nama wajib, harga dan modal bilangan bulat > 0. Sesudah simpan, produk muncul di tabel.
Kategori di tabel tampil sebagai label abu. Kartu "Tambah produk" diberi strip kuning di atas dan menempel (sticky) saat digulir di desktop.
HP: form di bawah daftar; tabel diganti daftar kartu (nama + kategori, lalu Harga / Modal / Terjual dengan label kecil) supaya harga tidak tersembunyi di balik geser horizontal.

### 5.5 Tempel pengumuman `/pengumuman`

Judul "Ada pengumuman biaya baru?"; subjudul "Tempel teksnya di sini. AI akan mencari tarif, kategori, dan tanggal berlakunya."
Kartu: judul "Isi pengumuman"; kanan "Coba contoh:" + tombol "Lengkap", "Tanpa tanggal", "Bukan soal biaya" (mengisi textarea). Textarea tinggi (~300px), placeholder "Tempel pengumuman dari Seller Center, email, atau grup seller". Bawah: tombol bergaris putus-putus "Atau pilih berkas PDF" (input file .pdf, tampilkan nama berkas terpilih), tombol hitam "Baca dengan AI" (status memproses: "Membaca…" dan nonaktif).

Teks contoh:
- Lengkap: "Kepada penjual Marketplace A,\n\nMelalui pengumuman tanggal 1 Oktober 2026 ini, kami menyampaikan penyesuaian biaya administrasi yang berlaku mulai 1 Januari 2027.\n\nUntuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.\n\nKategori lain tidak mengalami perubahan."
- Tanpa tanggal: sama tetapi tanpa kalimat tanggal berlaku: "Kepada penjual Marketplace A,\n\nKami menyampaikan penyesuaian biaya administrasi. Untuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan."
- Bukan soal biaya: "Selamat! Toko kamu terpilih mengikuti pelatihan foto produk gratis. Daftar sekarang karena kursinya terbatas."

Kanan "Pernah dibaca" (judul + garis hitam tebal): daftar pengumuman toko. Tiap item: judul tautan bergaris bawah, misalnya "Fashion naik ke 15%" (atau "Alat tulis turun ke 5%"); "Marketplace A, berlaku 1 Januari 2027"; status: "3 usulan menunggu" (merah), "Tidak ada produk rugi" (hitam), "Belum diperiksa", "Semua usulan sudah diputuskan".
Tautan: status dibaca → periksa; dihitung → `/usulan`.

Error (kotak merah muda di bawah textarea, textarea border merah):
- Kosong: "Tempel teks pengumumannya dulu." / "Kolom ini masih kosong. Tempel teks pengumuman atau pilih berkas PDF."
- Bukan soal biaya: judul "Ini sepertinya bukan pengumuman biaya." teks "AI tidak menemukan tarif atau potongan di teks ini. Tidak ada data yang disimpan."
- AI gagal membaca: "AI tidak menjawab. Coba lagi sebentar lagi. Tidak ada data yang disimpan."
- PDF bukan PDF / terlalu besar (>5 MB): pesan yang menyebutkan masalahnya.

Sukses → simpan pengumuman (status "dibaca") dan ke `/pengumuman/[id]/periksa`.

### 5.6 Periksa bacaan AI `/pengumuman/[id]/periksa`

Judul "Apakah bacaan AI sudah benar?"; subjudul "Cocokkan dengan pengumuman aslinya. Angka ini dipakai untuk semua hitungan, jadi betulkan kalau ada yang salah."
Kiri kartu "Pengumuman asli": teks asli dengan paragraf terjaga; bagian yang dipakai AI diberi latar kuning (dari `sorotan`). Kaki kartu: "Bagian kuning adalah kata yang dipakai AI."
Kanan kartu border hitam "Hasil bacaan AI", grid 2 kolom: "Marketplace", "Kategori", "Potongan lama", "Potongan baru", "Tanggal diumumkan", "Tanggal berlaku", "Biaya proses", "Batas maksimal". Nilai tampil "8%", "1 Oktober 2026", "Rp1.250"; kolom kosong placeholder "Tidak disebutkan". Input tanggal boleh `type="date"`.
Kotak info biru: "Jeda pemberitahuan 92 hari, sudah memenuhi batas tiga bulan." atau kalau kurang: kotak merah muda "Jeda pemberitahuan N hari, kurang dari tiga bulan." (hitungan tetap boleh lanjut). Kalau salah satu tanggal kosong, kotak tidak tampil.
Tombol hitam "Sudah benar, hitung dampaknya" dan sekunder "Kembali".
Tanggal berlaku kosong: kotak kuning muda di atas tombol "Tanggal berlaku tidak ditemukan di pengumuman. AI tidak menebak. Isi tanggalnya sendiri." Kolom wajib sebelum lanjut: kategori, potongan baru, tanggal berlaku, biaya proses; pesan per kolom.
Submit → simpan koreksi, status "diperiksa", buat analisis, jalankan agen, ke `/pengumuman/[id]/hitung`.

### 5.7 AI menghitung `/pengumuman/[id]/hitung`

Saat berjalan: judul "AI sedang menghitung", subjudul "Langkah muncul satu per satu. Tidak ada harga yang berubah."
Selesai: judul "Hitungan selesai", subjudul "6 langkah dikerjakan. Semua tercatat dan bisa kamu lihat lagi." Tombol sekunder kanan "Putar ulang" (memutar ulang animasi kemunculan langkah, tidak memanggil AI lagi).
Gagal: judul "Hitungan berhenti di langkah 4", subjudul "Kamu tidak perlu mengulang dari awal."

Panel kiri hitam: 6 baris, tiap baris penanda status kiri berupa lingkaran bernomor 1–6 yang dihubungkan garis vertikal, sama dengan panel "Langkah kerja AI" di Usulan (kuning = selesai, oranye `#FF8A5B` = gagal, lingkaran bergaris putus abu = menunggu, cincin kuning berkedip = berjalan; kedipan mati kalau pengguna memilih kurangi gerakan), judul putih, nama fungsi mono abu di bawahnya, ringkasan kuning di kanan. Di atas daftar ada progress bar "n/6". Panel ini tidak berjudul:
1. "Menyimpan tarif baru" `simpan_tarif` — "Fashion 8% ke 15%"
2. "Mengecek jeda pemberitahuan" `cek_jeda_pemberitahuan` — "92 hari, memenuhi tiga bulan"
3. "Mencari produk yang terdampak" `ambil_produk_terdampak` — "5 dari 20 produk"
4. "Menghitung untung dengan tarif baru" `hitung_dampak` — "3 rugi, 2 masih untung"
5. "Membandingkan pilihan tiap produk" `bandingkan_opsi` — "4 pilihan dibandingkan"
6. "Menyusun usulan" `buat_usulan` — "3 usulan siap"
Langkah gagal: ringkasan oranye "Gagal"; langkah sesudahnya redup.
Bawah panel, selesai: kotak kuning "AI berhenti di sini." / "Sekarang giliranmu memutuskan." + tombol hitam "Lihat 3 usulan" (ke `/usulan`). Kalau 0 usulan: "Tidak ada produk yang rugi. Tidak ada usulan." + tombol "Kembali ke ringkasan".
Gagal: kotak merah muda "AI tidak menjawab." / "Langkah 1 sampai 3 sudah tersimpan. Tidak ada harga yang berubah." + tombol merah tua `#7A1F0A` "Coba lagi langkah 4".

Panel kanan putih: judul "Untung sekarang" (tarif lama) sampai langkah 4 selesai, lalu "Untung mulai 1 Januari" (tarif baru). BatangUntung tiap produk terdampak + legenda.

Halaman mengambil status lewat polling `GET /api/analisis/[id]` tiap ±700 ms sampai selesai/gagal. Kemunculan langkah dianimasikan satu per satu (jeda ±400 ms) walaupun data sudah lengkap.

### 5.8 Usulan `/usulan`

Judul "3 usulan untuk kamu putuskan" (angka = usulan menunggu; kalau 0 dan ada yang sudah diputuskan: "Semua usulan sudah diputuskan"; kalau tidak ada usulan sama sekali: "Belum ada usulan" + teks "Tempel pengumuman biaya, lalu AI akan menyiapkan usulan di sini." + tombol "Tempel pengumuman"). Subjudul "Harga di toko tidak berubah sebelum kamu menyetujuinya. Angka harga baru boleh kamu ganti." Legenda.

Kartu per usulan (analisis terbaru): ikon produk; judul Barlow ("Naikkan harga celana chino", "Jual kaus kaki dalam paket isi 3", "Naikkan harga kaos polos katun"); alasan, contoh:
- "Dengan harga lama, tiap pesanan rugi Rp2.500. Naik Rp7.000 cukup untuk mendekati untung semula."
- "Biaya proses Rp1.250 terlalu besar untuk satu pasang. Dalam paket, biaya itu hanya kena sekali."
- "Dengan harga lama, tiap pesanan rugi Rp250. Naik Rp3.000 membuat produk ini untung lagi."
Di samping judul (di bawahnya di HP): teks "0 dari 3 usulan sudah diputuskan" dengan bar progres.

Dua BatangUntung berdampingan dengan tarif baru: kiri label "Harga lama" (harga lama), kanan label "Harga baru" (mengikuti angka yang diketik seller); kalau isi paket berubah, label diberi akhiran "(isi 1)" / "(paket isi 3)". Baris aksi di kaki kartu (latar `#FAF9F5`): "Harga lama" + harga dicoret (Barlow abu, misal "Rp95.000"); "Harga baru (Rp)" input angka besar Barlow, border hitam 2px, tinggi 48px (nilai "102.000", boleh diganti); "Hasil per pesanan" "untung Rp3.450" (dihitung ulang langsung saat diketik, merah kalau rugi); tombol "Tolak" dan "Setujui".
Harga baru masih rugi: kotak merah muda dengan ikon peringatan di bawah baris aksi "Harga ini masih rugi RpX tiap pesanan." Input tidak ditandai salah, karena harga itu boleh. Setujui tetap boleh.
Sesudah diputuskan, kartu menyusut jadi satu baris: ikon, judul, label "Disetujui" (kuning) atau "Ditolak" (abu) + harga final, dan tombol sekunder "Ubah pilihan". Input dan batang tidak ditampilkan.
Bawah daftar: tombol sekunder "Lihat hasilnya di toko".
Panel kanan hitam "Langkah kerja AI": linimasa vertikal 6 butir dengan lingkaran bernomor (kuning penuh = selesai, garis kuning = belum selesai): "Menyimpan tarif baru" `simpan_tarif`; "Mengecek jeda: 92 hari" `cek_jeda_pemberitahuan`; "Menemukan 5 produk terdampak" `ambil_produk_terdampak`; "Menemukan 3 produk yang rugi" `hitung_dampak`; "Membandingkan 4 pilihan per produk" `bandingkan_opsi`; "Menyusun 3 usulan" `buat_usulan`. Kotak kuning bawah "AI berhenti di sini dan menunggu keputusanmu."
Usulan "kembalikan harga lama" (dari Toko) juga tampil di sini sebagai kartu: judul "Kembalikan harga celana chino", alasan "Diajukan dari riwayat harga.".
HP: satu kolom; tombol Tolak dan Setujui memenuhi lebar kartu (dua kolom sama besar); panel langkah AI pindah ke bawah daftar usulan.

### 5.9 Toko `/toko`

Judul "2 harga di toko sudah berubah" (N = produk yang harganya berbeda dari sebelum analisis terbaru; kalau 0: "Harga di toko belum berubah"). Subjudul "Ini toko simulasi, seperti yang dilihat pembeli. Label kuning menandai harga baru yang kamu setujui."
Grid kartu produk (5 kolom desktop, 2 kolom HP) untuk produk kategori terdampak: gambar besar di kotak abu, nama, label harga. Kartu yang harganya berubah tampil lebih dulu dengan border hitam dan bayangan bawah kuning. Harga baru disetujui: label kuning, harga besar Barlow, "tadinya ~~Rp95.000~~". Lainnya: label putih border hitam, "harga tetap". Produk berhenti dijual: label "Berhenti dijual" bergaris putus-putus dan gambarnya pudar.
Kotak merah muda kalau ada produk yang masih rugi dengan tarif baru: judul "Masih rugi mulai 1 Januari" (sesudah tanggal berlaku: "Masih rugi"); teks "**Kaus kaki** tetap Rp12.000, rugi Rp550 tiap pesanan." (satu baris per produk); tombol sekunder merah "Lihat usulannya lagi" (ke `/usulan`).
"Riwayat perubahan harga": tabel "Produk", "Perubahan" ("Rp95.000 ke Rp102.000"), "Disetujui" ("Pemilik toko, 25 Des 19.42"), "Pembatalan" (tautan "Ajukan harga lama"). Klik membuat usulan "kembalikan" berstatus menunggu, lalu tautan berganti teks "Menunggu persetujuan" (tautan ke `/usulan`). Baris pembalikan ditulis apa adanya. Di HP tabel menjadi daftar seperti daftar transaksi (ikon, nama, "Pemilik toko, waktu", perubahan, aksi).
Riwayat kosong: kotak "Belum ada harga yang disetujui. Harga produk baru berubah setelah kamu menekan Setujui di halaman Usulan." bukan tabel kosong.

## 6. Keadaan error (ringkas)

| Keadaan | Layar | Pesan |
|---|---|---|
| Kolom masih kosong | Pengumuman | minta menempel teks dulu |
| Teks bukan soal biaya | Pengumuman | "Ini sepertinya bukan pengumuman biaya." + tidak ada data disimpan |
| Tanggal berlaku tidak ditemukan | Periksa | AI tidak menebak, seller mengisi sendiri |
| AI tidak menjawab | Hitung | berhenti di langkah gagal, langkah sebelumnya tersimpan, "Coba lagi langkah N" |
| Usulan ditolak/belum diputuskan | Toko | harga tetap, kotak peringatan rugi per pesanan |
| Belum ada harga disetujui | Toko | penjelasan singkat, bukan tabel kosong |

## 7. Aksesibilitas

Kontras teks memenuhi WCAG AA (teks putih di kuning tidak boleh). Semua input punya label. Fokus keyboard terlihat (outline 2px hitam/biru). Tombol nonaktif saat memproses. Rugi tidak hanya ditandai warna (pakai kata "rugi" dan pola garis miring). Target sentuh ≥44px di HP.
