# Kontrak data JagaMargin

Untuk tim database (Zhafif). Dokumen ini menjelaskan apa yang harus dipenuhi implementasi database supaya backend tidak perlu diubah.

## Ringkasnya

- Backend hanya memakai interface `Repo` di `src/server/repo/contract.ts`. Tipe datanya ada di `src/domain/types.ts`.
- Implementasi sekarang: in-memory di `src/server/repo/memory/` (berisi data contoh "Toko Contoh").
- **Data in-memory hilang setiap server restart** dan tidak dibagi antar-instance server. Untuk demo lokal ini cukup, tetapi deploy produksi butuh database.

## Cara mengganti implementasi

1. Buat folder baru, misalnya `src/server/repo/db/`, berisi fungsi `buatRepoDb(): Repo` yang memenuhi semua method di `contract.ts`.
2. Daftarkan di `src/server/repo/index.ts`:

   ```ts
   export function getRepo(): Repo {
     repo ??= process.env.DATABASE_URL ? buatRepoDb() : buatRepoMemory();
     return repo;
   }
   ```

3. Isi database dengan data contoh yang sama dengan `src/server/repo/memory/seed.ts` (toko 1, akun `demo@jagamargin.id` / `demo12345`, 20 produk, 2 pengumuman). Test di `src/server/repo/memory/repo.test.ts` bisa dipakai sebagai acuan perilaku: jalankan test yang sama terhadap `buatRepoDb()`.

Jangan mengubah `contract.ts` tanpa berbicara dengan backend (Rafli). Kalau perlu kolom tambahan, tambahkan di database saja selama method kontrak tetap mengembalikan bentuk yang sama.

## Aturan umum

- Uang selalu bilangan bulat rupiah. Persen disimpan sebagai angka (8 = 8%, boleh 2.5), jadi kolom persen bertipe `decimal`.
- Tanggal kalender `"YYYY-MM-DD"` (kolom `date`). Waktu kejadian string ISO 8601 lengkap (kolom `timestamptz`).
- Id bilangan bulat naik.
- Method `get` mengembalikan `null` kalau tidak ada. Method yang mengubah data melempar `Error` kalau datanya tidak ada atau tidak sah.
- Objek yang dikembalikan adalah salinan. Pemanggil tidak boleh bisa mengubah data tanpa lewat repo.
- Repo tidak memeriksa sesi. Pemeriksaan "data ini milik toko si pemilik sesi" dikerjakan service.

## Daftar method

| Method | Aturan |
|---|---|
| `akun.cariByEmail(email)` | Tidak peduli huruf besar/kecil. |
| `akun.get(id)`, `toko.get(id)` | Akun wajib membawa `sesiNonce` (lihat AKUN di bawah). |
| `produk.listByToko(tokoId)` | Urut id naik, termasuk produk tidak aktif. |
| `produk.get(id)` | |
| `produk.tambah(data)` | `isiPaket = 1`, `aktif = true`, `gambar` default `null`. |
| `penjualan.totalPerProduk(tokoId)` | `{ [produkId]: total jumlah }` untuk produk toko itu. Produk tanpa penjualan boleh tidak muncul. |
| `pengumuman.listByToko(tokoId)` | Urut `dibuatPada` turun (terbaru di atas), lalu id turun. |
| `pengumuman.tambah(data)` | `status = "dibaca"`, `dibuatPada = sekarang`. Menyimpan `sorotan` apa adanya. |
| `pengumuman.update(id, patch)` | Hanya kolom yang dikirim yang berubah. Tidak mengubah `sorotan`. |
| `tarif.listByPengumuman(id)` | Urut id naik. |
| `tarif.simpan(pengumumanId, daftar)` | Hapus semua tarif pengumuman itu, lalu simpan daftar baru. Satu transaksi. |
| `analisis.tambah(tokoId, pengumumanId)` | Satu transaksi: analisis `status = "berjalan"` dan 6 baris LOG_AGEN `status = "menunggu"`, `urutan` 1–6, `fungsi` sesuai `NAMA_FUNGSI`. Gagal kalau pengumuman bukan milik toko itu. |
| `analisis.terbaruByPengumuman(id)` | Analisis dengan id terbesar, atau `null`. |
| `analisis.updateStatus(id, status)` | `"berjalan"`, `"selesai"`, atau `"gagal"`. |
| `langkah.listByAnalisis(id)` | Selalu 6 baris, urut `urutan`. |
| `langkah.update(analisisId, fungsi, patch)` | Ubah `status`; `ringkasan` dan `hasil` hanya kalau dikirim. `waktu = sekarang`. `hasil` disimpan sebagai JSON. |
| `usulan.listByAnalisis(id)` | Urut id naik. |
| `usulan.listByToko(tokoId)` | Usulan untuk produk toko itu, termasuk yang `analisisId = null`. Urut `dibuatPada` turun. |
| `usulan.tambah(data)` | `status = "menunggu"`, `dibuatPada = sekarang`. Gagal kalau `jenisOpsi = "kembalikan"` dan produk itu sudah punya usulan `"kembalikan"` yang `"menunggu"` (paling banyak satu per produk; di database: unique index parsial `(produk_id) WHERE jenis_opsi = 'kembalikan' AND status = 'menunggu'`). |
| `usulan.hapusMenungguByAnalisis(id)` | Hapus usulan `"menunggu"` milik analisis itu. Usulan yang sudah punya PERSETUJUAN (pernah diputuskan lalu dibatalkan) **tidak** dihapus supaya riwayat tidak putus. |
| `keputusan.setujui` | Lihat di bawah. |
| `keputusan.tolak` | Lihat di bawah. |
| `keputusan.batalkan` | Lihat di bawah. |
| `riwayat.listByToko(tokoId)` | RIWAYAT_HARGA produk toko, digabung dengan PERSETUJUAN dan USULAN_HARGA-nya. Urut `waktu` turun, lalu id turun. |
| `demo.buatTokoDemo()` | Toko baru "Toko Contoh" + akun (`demo-<idToko>@jagamargin.local`, sandi acak, `namaTampil` "Pemilik toko") berisi salinan lengkap data contoh dengan id baru dan relasi yang benar. Toko lain tidak berubah. |

### Keputusan (wajib atomik)

Semua method keputusan memvalidasi dulu, baru mengubah. Kalau gagal, **tidak ada yang berubah**. Di database: satu transaksi, kunci baris usulan dan produk (`SELECT ... FOR UPDATE`) supaya dua klik bersamaan tidak sama-sama lolos.

**`setujui({ usulanId, hargaFinal, oleh, waktu })`**

- Gagal kalau usulan tidak ada, status bukan `"menunggu"`, atau `hargaFinal` bukan bilangan bulat ≥ 0.
- **Usulan basi:** lempar `UsulanBasi` (kelas di `contract.ts`, wajib dipakai supaya service bisa menampilkan "Harga produk sudah berubah sejak usulan ini dibuat.") kalau `produk.harga !== usulan.hargaLama` atau `produk.isiPaket !== usulan.isiPaketLama`. Cek ini di dalam transaksi yang sama, sesudah baris produk dikunci.
- Usulan: `status = "disetujui"`. **`hargaBaru` tidak diubah** (tetap angka usulan AI); harga yang disetujui hanya disimpan di `PERSETUJUAN.hargaFinal` dan RIWAYAT_HARGA.
- PERSETUJUAN baru: `keputusan = "setuju"`, `hargaFinal`, `oleh`, `waktu`.
- RIWAYAT_HARGA baru: harga dan isi paket produk sebelum → sesudah.
- Produk: `harga = hargaFinal`, `isiPaket = usulan.isiPaketBaru`. `aktif = false` kalau `jenisOpsi = "berhenti_jual"`; `aktif = true` kalau `jenisOpsi = "kembalikan"`.

**`tolak({ usulanId, oleh, waktu })`**

- Gagal kalau status bukan `"menunggu"`.
- Usulan `status = "ditolak"`. PERSETUJUAN baru `keputusan = "tolak"`, `hargaFinal = usulan.hargaLama`. Harga produk tidak berubah, tidak ada RIWAYAT_HARGA.

**`batalkan({ usulanId, oleh, waktu })`** (tombol "Ubah pilihan")

- Usulan `"menunggu"`: gagal.
- Usulan `"ditolak"`: status kembali `"menunggu"`. Tidak ada baris baru. Gagal kalau usulan `"kembalikan"` dan produk itu sudah punya usulan `"kembalikan"` lain yang menunggu.
- Usulan `"disetujui"`:
  - Ambil PERSETUJUAN `"setuju"` terakhir usulan itu dan RIWAYAT_HARGA-nya.
  - Gagal kalau harga atau isi paket produk sekarang berbeda dari `hargaBaru`/`isiPaketBaru` riwayat itu, atau ada RIWAYAT_HARGA lain untuk produk itu sesudahnya.
  - PERSETUJUAN baru `keputusan = "tolak"`, `hargaFinal = harga lama`, `oleh`, `waktu`.
  - RIWAYAT_HARGA baru (pembalikan) yang terhubung ke persetujuan itu: harga/isi paket sekarang → sebelum persetujuan.
  - Produk kembali ke harga, isi paket, dan status aktif sebelum persetujuan.
  - Usulan `status = "menunggu"`. `hargaBaru` tidak berubah (tetap angka usulan AI).

Satu usulan bisa punya beberapa PERSETUJUAN (setuju, pembatalan, setuju lagi).

## Pemetaan ke ERD README

| Tipe TS | Tabel | Catatan |
|---|---|---|
| `Toko` | TOKO | sama |
| `Akun` | AKUN (baru) | |
| `Produk` | PRODUK | |
| `Penjualan` | PENJUALAN | sama |
| `PengumumanBiaya` | PENGUMUMAN_BIAYA | |
| `TarifBiaya` | TARIF_BIAYA | sama |
| `Analisis` | ANALISIS | `dibuatPada` kolom baru |
| `LogAgen` | LOG_AGEN | |
| `UsulanHarga` | USULAN_HARGA | |
| `Persetujuan` | PERSETUJUAN | |
| `RiwayatHarga` | RIWAYAT_HARGA | |

Nama kolom: camelCase di TS menjadi snake_case di database (`tglBerlaku` → `tgl_berlaku`).

## Perubahan yang dibutuhkan dari ERD README

- **AKUN (tabel baru):** `id`, `email` (unik, bandingkan tanpa peduli huruf besar), `password_hash` (format `scrypt$<salt>$<hash>`, dibuat `src/server/sandi.ts`), `nama_tampil`, `toko_id` FK ke TOKO, `sesi_nonce` (teks acak minimal 128 bit, mis. 32 karakter hex, dibuat sekali saat akun dibuat, termasuk akun seed dan akun demo). Nonce ikut di token sesi dan dicocokkan setiap request, supaya token lama tidak berlaku untuk akun lain yang mendapat id sama (misalnya sesudah data di-reset). Mengganti nonce = mengeluarkan semua sesi akun itu.
- **PENGUMUMAN_BIAYA:** tambah `toko_id` FK, `status` (`dibaca` / `diperiksa` / `dihitung`), `sorotan` (JSON, daftar `{ mulai, selesai, kolom }`), `dibuat_pada`. `marketplace`, `tgl_diumumkan`, `tgl_berlaku` boleh null.
- **TARIF_BIAYA:** `persen_lama`, `persen_baru`, `biaya_tetap`, `batas_maksimal` boleh null.
- **PRODUK:** tambah `isi_paket` (int, default 1), `gambar` (string, boleh null), `aktif` (bool, default true).
- **ANALISIS:** tambah `dibuat_pada`.
- **LOG_AGEN:** tambah `urutan` (1–6), `status` (`menunggu` / `berjalan` / `selesai` / `gagal`), `ringkasan` (boleh null). `hasil` bertipe JSON/JSONB.
- **USULAN_HARGA:** tambah `judul`, `isi_paket_lama`, `isi_paket_baru`, `dibuat_pada`. `analisis_id` boleh null (usulan "kembalikan" dari riwayat). `jenis_opsi`: `naik_harga` / `paket` / `kurangi_promo` / `berhenti_jual` / `kembalikan`. `status`: `menunggu` / `disetujui` / `ditolak`.
- **PERSETUJUAN:** tambah `oleh` (nama tampil). Relasi USULAN_HARGA ke PERSETUJUAN menjadi **satu ke banyak** (`||--o{`), bukan satu ke satu, karena pembatalan menambah persetujuan baru.
- **RIWAYAT_HARGA:** tambah `produk_id` FK, `isi_paket_lama`, `isi_paket_baru`. Disarankan juga `aktif_lama` dan `aktif_baru` (bool) supaya `batalkan` bisa mengembalikan status aktif produk; implementasi in-memory menyimpan nilai ini di tempat terpisah karena tipe `RiwayatHarga` belum punya kolomnya.
