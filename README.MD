# JagaMargin

JagaMargin membantu seller kecil di marketplace supaya tidak jualan rugi saat biaya marketplace berubah. AI membaca pengumuman biaya, mencari produk yang bakal rugi, lalu mengusulkan harga atau langkah lain. Harga baru berubah setelah seller menyetujuinya.

> **Status:** masih dikembangkan untuk Tech League 2026, cabang Software Development. Bagian bertanda `[isi]` belum final.

- **Aplikasi:** `[isi: tautan aplikasi]`
- **Video demo:** `[isi: tautan video]`

**Tim**

- Noval ([@noval110](https://github.com/noval110)): AI
- Rafli: Frontend dan Backend
- Zhafif: Database

## Fitur utama

Centang fitur yang sudah berjalan di aplikasi, bukan yang baru direncanakan.

AI memakai Gemini kalau `AI_API_KEY` diisi, dan AI palsu kalau kosong. Database masih diganti penyimpanan di memori, jadi data kembali ke contoh awal setiap server dijalankan ulang.

- [x] Membaca pengumuman biaya dan mengambil tarif, kategori, serta tanggal berlakunya
- [x] Meminta seller memeriksa dan membetulkan hasil bacaan AI
- [x] Mengecek jeda antara tanggal pengumuman dan tanggal berlaku
- [x] Menghitung untung tiap produk sebelum dan sesudah biaya berubah
- [x] Membandingkan pilihan: naik harga, jual paket, kurangi promo, atau berhenti jual (kurangi promo masih ditampilkan sebagai belum tersedia)
- [x] Mengirim usulan ke seller untuk disetujui, diubah, atau ditolak
- [x] Mengubah harga di toko simulasi setelah disetujui dan mencatat riwayatnya
- [x] Mengembalikan harga lama, juga dengan persetujuan seller
- [x] Menampilkan setiap langkah kerja AI

### Cara kerja

```mermaid
flowchart LR
    A[Tempel pengumuman] --> B[AI membaca tarif]
    B --> C[Seller memeriksa]
    C --> D[Agen AI memanggil fungsi]
    D --> E[Usulan harga]
    E --> F{Seller memutuskan}
    F -->|Setuju| G[Harga toko berubah]
    F -->|Tolak| H[Harga tetap]
    G --> I[Riwayat harga]
```

Fungsi yang bisa dipanggil agen:

- `simpan_tarif`: menyimpan tarif yang sudah diperiksa seller
- `cek_jeda_pemberitahuan`: menghitung jarak tanggal pengumuman ke tanggal berlaku
- `ambil_produk_terdampak`: mencari produk yang kategorinya terkena tarif baru
- `hitung_dampak`: menghitung untung sebelum dan sesudah biaya berubah
- `bandingkan_opsi`: membandingkan pilihan untuk tiap produk
- `buat_usulan`: menyimpan usulan dengan status menunggu persetujuan

Agen tidak punya fungsi untuk mengubah harga. Perubahan harga hanya dijalankan backend setelah ada persetujuan yang tersimpan.

### Rumus untung

```text
untung = harga - modal - potongan marketplace - biaya proses
```

Potongan dihitung dari harga jual dan dibatasi `batas_maksimal` kalau pengumumannya menyebutkan. Semua hitungan uang dikerjakan backend, bukan AI.

Contoh untuk pengujian: harga Rp30.000, modal Rp24.500, dan biaya proses Rp1.250. Hasilnya untung Rp1.850 pada potongan 8%, dan rugi Rp250 pada potongan 15%.

### Rancangan database

```mermaid
erDiagram
    TOKO ||--o{ PRODUK : memiliki
    TOKO ||--o{ ANALISIS : menjalankan
    PENGUMUMAN_BIAYA ||--o{ ANALISIS : dianalisis
    PENGUMUMAN_BIAYA ||--o{ TARIF_BIAYA : berisi
    PRODUK ||--o{ PENJUALAN : terjual
    PRODUK ||--o{ USULAN_HARGA : diusulkan
    ANALISIS ||--o{ USULAN_HARGA : menghasilkan
    ANALISIS ||--o{ LOG_AGEN : mencatat
    USULAN_HARGA ||--o| PERSETUJUAN : diputuskan
    PERSETUJUAN ||--o| RIWAYAT_HARGA : mengubah

    TOKO {
        int id PK
        string nama
        string email
    }
    PRODUK {
        int id PK
        int toko_id FK
        string nama
        string kategori
        int modal
        int harga
    }
    PENJUALAN {
        int id PK
        int produk_id FK
        int jumlah
        date tanggal
    }
    PENGUMUMAN_BIAYA {
        int id PK
        string marketplace
        text isi
        date tgl_diumumkan
        date tgl_berlaku
    }
    TARIF_BIAYA {
        int id PK
        int pengumuman_id FK
        string kategori
        decimal persen_lama
        decimal persen_baru
        int biaya_tetap
        int batas_maksimal
    }
    ANALISIS {
        int id PK
        int toko_id FK
        int pengumuman_id FK
        string status
    }
    USULAN_HARGA {
        int id PK
        int analisis_id FK
        int produk_id FK
        string jenis_opsi
        int harga_lama
        int harga_baru
        text alasan
        string status
    }
    PERSETUJUAN {
        int id PK
        int usulan_id FK
        string keputusan
        int harga_final
        datetime waktu
    }
    RIWAYAT_HARGA {
        int id PK
        int persetujuan_id FK
        int harga_lama
        int harga_baru
        datetime waktu
    }
    LOG_AGEN {
        int id PK
        int analisis_id FK
        string fungsi
        text hasil
        datetime waktu
    }
```

## Teknologi

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4
- **Backend:** Next.js Server Actions dan route handler, Zod untuk validasi, jose untuk sesi login; test dengan Vitest dan Playwright
- **Database:** `[isi: database relasional, misalnya PostgreSQL]`
- **Model AI:** Google Gemini (3.8 Flash, dengan cadangan 3.6 Flash dan 3.5 Flash-Lite)
- **Deployment:** `[isi]`

## Kebutuhan sistem

- Git
- Node.js 22 atau lebih baru, dengan npm
- `[isi: database dan versinya]`
- API key untuk model AI

## Variabel lingkungan

Salin `.env.example` menjadi `.env`, lalu isi nilainya. Berkas `.env` tidak boleh masuk ke repo.

```env
# Alamat koneksi database
DATABASE_URL=

# API key dan nama model AI, hanya dipakai di server
AI_API_KEY=
AI_MODEL=

# Kunci acak untuk sesi login
SESSION_SECRET=
```

## Cara menjalankan

1. Salin repo ini.

   ```bash
   git clone https://github.com/noval110/jagamargin.git
   cd jagamargin
   ```

2. Siapkan variabel lingkungan.

   ```bash
   cp .env.example .env
   ```

3. Pasang dependensi: `npm install`
4. Buat tabel dan isi data contoh: `[isi perintahnya]` (selama masih memakai penyimpanan di memori, data contoh dimuat otomatis)
5. Jalankan aplikasi: `npm run dev`
6. Buka http://localhost:3000

Perintah lain: `npm test` (unit test), `npm run test:e2e` (Playwright; pertama kali jalankan `npx playwright install chromium`), `npm run typecheck`, `npm run lint`, `npm run build`.

## Contoh penggunaan

1. Buka aplikasi dan pilih **Coba demo**.
2. Buka menu **Pengumuman**, lalu tempel teks ini:

   ```text
   Mulai 1 Januari 2027, biaya administrasi kategori Fashion di
   Marketplace A berubah dari 8% menjadi 15% dari harga jual.
   Biaya proses pesanan tetap Rp1.250 per pesanan.
   Diumumkan 1 Oktober 2026.
   ```

3. Tekan **Baca dengan AI**, lalu cocokkan hasilnya dengan teks asli.
4. Jalankan hitungan dan lihat produk yang bakal rugi.
5. Setujui atau tolak tiap usulan, lalu cek hasilnya di menu **Toko**.

## Akun demo

Akun ini khusus untuk mencoba aplikasi dan hanya berisi data contoh.

- **Email:** `demo@jagamargin.id`
- **Kata sandi:** `demo12345`

## Lisensi dan ucapan terima kasih

- **Lisensi:** `[isi: misalnya MIT, samakan dengan berkas LICENSE]`
- **Library dan lisensinya:** `[isi: nama library, versi, lisensi]`
- **Data:** toko, produk, penjualan, dan pengumuman contoh di aplikasi ini adalah data buatan. `[isi: sumber kalau memakai data publik]`
- **Foto produk** (`public/produk/`): dari Wikimedia Commons, dipotong dan diperkecil tanpa perubahan lain. Foto berlisensi CC BY-SA tetap berlisensi sama.
  - Celana chino: [Chino pants.jpg](https://commons.wikimedia.org/wiki/File:Chino_pants.jpg), Kuha455405, CC BY-SA 3.0
  - Kaus kaki: [Villased sokid, STM 1998.jpg](https://commons.wikimedia.org/wiki/File:Villased_sokid,_STM_1998.jpg), Linda Helü (pembuat), Toomas Tuul (foto), CC0
  - Kaos polos katun: [Worn T-shirt white.png](https://commons.wikimedia.org/wiki/File:Worn_T-shirt_white.png), Taylor_49, CC BY-SA 4.0
  - Kemeja flanel: [Flanell 1.jpg](https://commons.wikimedia.org/wiki/File:Flanell_1.jpg), Ryj, CC BY-SA 3.0
  - Topi kanvas: [Baseball cap.jpg](https://commons.wikimedia.org/wiki/File:Baseball_cap.jpg), TexasRebel, Public domain
  - Botol minum: [Multiple reusable water bottles.jpg](https://commons.wikimedia.org/wiki/File:Multiple_reusable_water_bottles.jpg), Worlds Direction, CC0
  - Kotak makan: [Lunchbox 02.jpg](https://commons.wikimedia.org/wiki/File:Lunchbox_02.jpg), Jeuwre, CC BY-SA 4.0
  - Lap microfiber: [Texture of blue cleaning cloth.JPG](https://commons.wikimedia.org/wiki/File:Texture_of_blue_cleaning_cloth.JPG), Philippe Alès, CC BY-SA 3.0
  - Gantungan baju: [Wood clothes hanger.png](https://commons.wikimedia.org/wiki/File:Wood_clothes_hanger.png), RL0919, CC BY-SA 4.0
  - Keset kaki: [Broken doormat 1.jpg](https://commons.wikimedia.org/wiki/File:Broken_doormat_1.jpg), Javier Perez Montes, CC BY-SA 4.0
  - Sabun cuci muka: [Soap in blue dish.JPG](https://commons.wikimedia.org/wiki/File:Soap_in_blue_dish.JPG), TheLewisRepublic, Public domain
  - Pelembap bibir: [Lip balm.jpg](https://commons.wikimedia.org/wiki/File:Lip_balm.jpg), Helar Lukats, CC BY-SA 4.0
  - Sisir kayu: [Comb for hair.jpg](https://commons.wikimedia.org/wiki/File:Comb_for_hair.jpg), MrBeastRapper, CC BY-SA 4.0
  - Kapas wajah: [Watte Pad.jpg](https://commons.wikimedia.org/wiki/File:Watte_Pad.jpg), joho345, CC BY-SA 3.0
  - Buku catatan A5: [Spiralbinderücken -- 2022 -- 9722.jpg](https://commons.wikimedia.org/wiki/File:Spiralbinder%C3%BCcken_--_2022_--_9722.jpg), Dietmar Rabich, CC BY-SA 4.0
  - Pulpen gel: [Sakura Gelly Roll 08 Pens.jpg](https://commons.wikimedia.org/wiki/File:Sakura_Gelly_Roll_08_Pens.jpg), TylerDignam, CC BY 4.0
  - Stabilo kuning: [Yellow Highlighter (50468951487).jpg](https://commons.wikimedia.org/wiki/File:Yellow_Highlighter_(50468951487).jpg), Free Images, CC BY 2.0
  - Penggaris 30 cm: [Measurement unit.jpg](https://commons.wikimedia.org/wiki/File:Measurement_unit.jpg), Gowolves109, Public domain
  - Map plastik: [Schnellhefter Kunststoff.jpg](https://commons.wikimedia.org/wiki/File:Schnellhefter_Kunststoff.jpg), Rico Heil (silmaril), CC BY-SA 3.0
- **Alat bantu AI:** `[isi: nama alat dan dipakai untuk bagian apa]`

Terima kasih kepada GDGoC IPB selaku penyelenggara Tech League 2026.

## Catatan pengembangan

- Kerjakan fitur di branch sendiri, misalnya `ai/baca-pengumuman`, `fe/halaman-usulan`, atau `be/hitung-dampak`. Gabungkan ke `main` lewat pull request.
- Pastikan `main` selalu bisa dijalankan.
- Jangan simpan API key atau kata sandi asli di kode. Kalau telanjur masuk ke GitHub, segera buat key baru, karena menghapus berkasnya tidak cukup.
- Nama kategori di `PRODUK` dan `TARIF_BIAYA` harus sama persis.
- Simpan uang sebagai bilangan bulat rupiah.
- Fitur baru berhenti ditambah pada 2 Januari 2027. Kode terkunci pada 6 Januari 2027 pukul 23.59 WIB.
