# Backend JagaMargin

Acuan untuk layar. UI hanya memanggil `src/server/services/*` (di Server Component) dan `src/app/_aksi/*` (Server Actions). Jangan memanggil repo atau AI langsung dari layar.

## Sesi (`src/server/auth.ts`)

- JWT HS256 (jose) di cookie httpOnly `jm_sesi`, sameSite lax, secure di production, umur 7 hari. Payload `{ akunId, tokoId, namaTampil, sesiNonce }`.
- Kunci dari `SESSION_SECRET`. Production: wajib ada, minimal 32 karakter. Development: kalau kosong, pakai kunci dev tetap dan menulis peringatan.
- `buatSesi(akun)`, `hapusSesi()`: hanya di Server Action atau Route Handler.
- `bacaSesi(): Promise<Sesi | null>`: token sah, akunnya masih ada, dan `sesiNonce` token sama dengan `akun.sesiNonce` (id akun in-memory dipakai ulang sesudah restart; nonce acak per akun mencegah token lama menempel ke akun lain). Di-cache per request.
- `butuhSesi(): Promise<Sesi>`: `redirect("/masuk")` kalau tidak ada sesi. `src/app/(app)/layout.tsx` sudah memanggilnya, tetapi halaman tetap memanggilnya sendiri untuk mendapat `tokoId`.

## Aturan keamanan

- Setiap service menerima `tokoId` dari sesi sebagai argumen pertama (atau `sesi` untuk keputusan) dan memeriksa bahwa setiap id (produk, pengumuman, analisis, usulan, riwayat) milik toko itu. Kalau bukan, atau tidak ada, service melempar `TidakDitemukan` (`src/server/services/galat.ts`). Halaman: `if (isTidakDitemukan(e)) notFound()`.
- **Harga produk hanya berubah lewat `setujuiUsulan` dan `ubahPilihan`** (yang memanggil `repo.keputusan.setujui`/`batalkan`). Alat agen dan AI tidak pernah mengubah harga. Mengembalikan harga lama = usulan `kembalikan` yang juga harus disetujui.
- Semua input browser divalidasi Zod di server. Argumen yang diikat di klien (id, harga) tetap divalidasi.
- Pesan error untuk pengguna dalam bahasa Indonesia; detail error hanya di log server.

## Services

Semua uang bilangan bulat rupiah. `Batang = { potongan, biayaProses, untung }` siap untuk `BatangUntung`. Tipe lengkap ada di file masing-masing.

### `akun.ts`
| Fungsi | Hasil |
|---|---|
| `masuk(email, sandi)` | `Akun \| null` |
| `mulaiDemo()` | `Akun` (toko demo baru berisi data contoh) |
| `getNamaToko(tokoId)` | `string` |

### `ringkasan.ts`
`getRingkasan(tokoId): Ringkasan`
```
{ namaToko, pengumuman: PengumumanBiaya | null, marketplace, kategori, persenLama, persenBaru,
  tglBerlaku, sisaHari: number | null, sudahBerlaku, jumlahRugi, jumlahTerdampak, totalProduk,
  tujuanTombol: string | null,   // "/pengumuman/[id]/periksa" (dibaca/diperiksa) atau "/usulan" (dihitung)
  baris: [{ produk, untungSekarang, batangBaru: Batang }] }
```
Sumber: pengumuman terbaru yang tarifnya tersimpan dan lengkap. Terdampak = produk aktif kategori tarif. `totalProduk` = produk aktif. Kalau belum ada: `pengumuman: null`, `baris: []`.

### `produk.ts`
- `listProduk(tokoId)` → `{ produk: Array<Produk & { terjual }>, kategori: string[] }` (termasuk produk `aktif: false` = "Berhenti dijual"; paket: `isiPaket > 1`).
- `tambahProduk(tokoId, { nama, kategori, harga, modal })` → `{ ok: true, produk } | { ok: false, errorKolom }`. Nama 1–80 (trim), kategori wajib, harga/modal bilangan bulat 1–1.000.000.000.

### `pengumuman.ts`
- `listPengumuman(tokoId)` → `ItemPengumuman[]`: `{ id, judul, keterangan, status, label, nada: "merah" | "biasa" | "redup", href }`.
  - judul: "Fashion naik ke 15%", "Alat tulis turun ke 5%", "Fashion tetap 8%", "Fashion jadi 15%" (persen lama tidak disebut), "Pengumuman biaya" (tarif kosong).
  - label: "Belum diperiksa" (dibaca, href periksa); "Sedang dihitung" / "Hitungan berhenti" (diperiksa, href hitung); "N usulan menunggu" (merah), "Tidak ada produk rugi", "Semua usulan sudah diputuskan" (dihitung, href `/usulan`).
- `bacaPengumuman(tokoId, { teks?, pdf?: { nama, data: Uint8Array } })` → `{ ok: true, pengumumanId } | { ok: false, kode }`, kode: `"kosong" | "bukan_biaya" | "ai_gagal" | "pdf_tidak_valid" | "pdf_terlalu_besar" | "terlalu_panjang"`. Teks maksimal 20.000 karakter (diutamakan kalau keduanya terisi), PDF maksimal 5 MB dan harus diawali `%PDF-`. Bukan biaya / gagal: tidak ada yang disimpan. Sukses: pengumuman status "dibaca" + tarif (hanya kalau kategori terbaca).
- `getPeriksa(tokoId, id)` → `{ pengumuman, kolom: KolomBacaan, jeda: { hari, memenuhiTigaBulan } | null }`. Sorotan ada di `pengumuman.sorotan`, teks di `pengumuman.isi`.
- `simpanPeriksa(tokoId, id, input, jadwalkan?)` → `{ ok: true, analisisId } | { ok: false, errorKolom, error? }`. Input sudah berupa angka: `kategori`, `persenBaru` (0–100), `tglBerlaku` ("YYYY-MM-DD" valid), `biayaTetap` (bulat ≥ 0) wajib; `marketplace`, `persenLama`, `tglDiumumkan`, `batasMaksimal` opsional (null). `tglBerlaku` tidak boleh sebelum `tglDiumumkan` bila keduanya terisi (`errorKolom.tglBerlaku` = "Tanggal berlaku tidak boleh sebelum tanggal diumumkan."). Ditolak dengan `error` (`errorKolom: {}`) kalau analisis terbaru pengumuman itu masih "berjalan". Kalau ada analisis lama, usulan menunggu-nya dibuang (`hapusMenungguByAnalisis`) supaya tidak bisa disetujui lewat id. Lalu menyimpan pengumuman + tarif, status "diperiksa", membuat analisis, dan `jadwalkan(() => jalankanAnalisis(id))`.

### `analisis.ts`
- `getAnalisis(tokoId, analisisId)` → `{ analisis, pengumumanId, langkah: LogAgen[6], kategori, tarifLama, tarifBaru, tglBerlaku, produk: [{ produk, batangLama, batangBaru }], jumlahUsulan, langkahGagal: number | null }`. Produk = hasil langkah 3 kalau sudah selesai, kalau belum produk aktif kategori tarif.
- `analisisTerbaru(tokoId, pengumumanId)` → `Analisis | null` (untuk halaman hitung yang menerima id pengumuman).
- `cobaLagi(tokoId, analisisId, jadwalkan?)` → `{ ok: true } | { ok: false, error }`. Hanya kalau status "gagal".
- `jalankanAnalisis(analisisId)`: tidak pernah melempar. Lihat "Cara agen berjalan".

### `usulan.ts`
- `getUsulan(tokoId)` → `{ analisisId, pengumumanId, tglBerlaku, kartu: KartuUsulan[], langkah: LogAgen[], ringkasanLangkah: [{ fungsi, teks, selesai }], jumlahMenunggu, jumlahDiputuskan, total }`.
  - `KartuUsulan = { usulan, produk, tarifBaru: TarifHitung | null, batangBaru: Batang | null, untungBaru: number | null, hargaBisaDiubah, keputusan: { keputusan: "setuju" | "tolak", hargaFinal, oleh, waktu } | null }`.
  - Pratinjau harga di klien: `hitungUntung({ harga, modal: produk.modal, isiPaket: usulan.isiPaketBaru }, tarifBaru)`.
  - `hargaBisaDiubah` false untuk `kembalikan` dan `berhenti_jual`. `untungBaru` = 0 untuk `berhenti_jual`.
  - `usulan.hargaBaru` selalu angka usulan AI (tidak ditimpa saat disetujui). Harga yang disetujui: `keputusan.hargaFinal` (dari persetujuan "setuju" terakhir).
  - `keputusan.oleh/waktu` hanya terisi untuk "setuju" (repo tidak menyimpan jejak tolak yang bisa dibaca); untuk "tolak" `hargaFinal` = harga lama.
  - Kartu: usulan analisis acuan (analisis selesai terbaru dari pengumuman terbaru berstatus "dihitung") + usulan `kembalikan` yang menunggu atau muncul/disetujui sesudah analisis itu.
  - `ringkasanLangkah[].teks`: "Menyimpan tarif baru", "Mengecek jeda: 92 hari", "Menemukan 5 produk terdampak", "Menemukan 3 produk yang rugi", "Membandingkan 4 pilihan per produk", "Menyusun 3 usulan".
- `setujuiUsulan(sesi, usulanId, hargaFinal)`, `tolakUsulan(sesi, usulanId)`, `ubahPilihan(sesi, usulanId)` → `{ ok: true } | { ok: false, error }`. `oleh` = `sesi.namaTampil`. Harga final bilangan bulat 1–1.000.000.000; untuk `kembalikan` dipaksa `usulan.hargaBaru`, untuk `berhenti_jual` dipaksa harga produk sekarang. Harga yang masih rugi tetap boleh. Kalau harga/isi paket produk sekarang ≠ `usulan.hargaLama`/`isiPaketLama` (usulan basi), `setujuiUsulan` mengembalikan `error` "Harga produk sudah berubah sejak usulan ini dibuat." (repo juga menolaknya secara atomik dengan `UsulanBasi`).

### `toko.ts`
- `getToko(tokoId)` → `{ jumlahBerubah, kategori, tglBerlaku, sudahBerlaku, kartu: [{ produk, hargaLama?, baru, berhentiJual }], masihRugi: [{ produk, harga, rugi }], riwayat: BarisRiwayat[] }`.
  - kartu: produk aktif kategori analisis acuan, ditambah produk kategori itu yang berhenti dijual lewat persetujuan usulan analisis itu (`berhentiJual: true`, label "Berhenti dijual", dihitung di `jumlahBerubah`). `baru` = harga sekarang hasil persetujuan usulan analisis itu yang masih berlaku. `masihRugi` hanya produk aktif.
  - `BarisRiwayat = { id, produk, hargaLama, hargaBaru, isiPaketLama, isiPaketBaru, oleh, waktu, jenis: "perubahan" | "pembatalan", bisaDiajukan, menunggu }`. `bisaDiajukan` → tautan "Ajukan harga lama"; `menunggu` → "Menunggu persetujuan" (ke `/usulan`).
- `ajukanHargaLama(tokoId, riwayatId)` → `{ ok: true, usulanId } | { ok: false, error }`. Membuat usulan `kembalikan` (judul "Kembalikan harga <nama>", alasan "Diajukan dari riwayat harga."). Ditolak kalau baris pembatalan, bukan riwayat terakhir produk itu, harga/isi paket produk ≠ `riwayat.hargaBaru`/`isiPaketBaru` (aturan yang sama dengan `bisaDiajukan`), atau sudah ada usulan kembalikan menunggu untuk produk itu (repo juga menolak usulan kembalikan kedua, jadi dua klik bersamaan hanya membuat satu).

## Server Actions (`src/app/_aksi/`)

Semua memanggil `butuhSesi()` lalu service, memvalidasi input, dan me-revalidate halaman terkait.

| Action | Input | Hasil |
|---|---|---|
| `aksiMasuk(prev, form)` | field `email`, `sandi` | `StateMasuk { error?, errorKolom?: { email?, sandi? }, email? }`; sukses `redirect("/ringkasan")` |
| `aksiCobaDemo()` | – | `redirect("/ringkasan")` |
| `aksiKeluar()` | – | `redirect("/")` |
| `aksiTambahProduk(prev, form)` | `nama`, `kategori`, `harga`, `modal` ("45.000" boleh) | `StateTambahProduk { ok?, error?, errorKolom? }` |
| `aksiBacaPengumuman(prev, form)` | `teks`, file `pdf` | `StateBaca { kode?, judul?, pesan?, teks? }`; sukses redirect ke `/pengumuman/[id]/periksa` |
| `aksiSimpanPeriksa.bind(null, pengumumanId)` | `marketplace`, `kategori`, `persenLama`, `persenBaru` ("8%" boleh), `tglDiumumkan`, `tglBerlaku` ("YYYY-MM-DD"), `biayaTetap`, `batasMaksimal` ("Rp1.250" boleh); kosong = tidak disebutkan | `StatePeriksa { error?, errorKolom?, nilai? }`; sukses agen dijalankan dengan `after()` lalu redirect ke `/pengumuman/[id]/hitung` |
| `aksiCobaLagi(analisisId)` | – | `{ ok, error? }` (agen lanjut di latar) |
| `aksiSetujui(usulanId, hargaFinal)` | – | `{ ok, error? }` |
| `aksiTolak(usulanId)` | – | `{ ok, error? }` |
| `aksiUbahPilihan(usulanId)` | – | `{ ok, error? }` |
| `aksiAjukanHargaLama(riwayatId)` | – | `{ ok, error? }` |

`StateBaca.judul`/`pesan` sudah berisi teks spec 5.5. `StateMasuk.email` dan `StateBaca.teks`/`StatePeriksa.nilai` mengembalikan isian supaya form bisa diisi ulang (sandi tidak pernah dikembalikan).

## Route API

`GET /api/analisis/[id]`: JSON `getAnalisis` untuk polling layar hitung. 401 `{ error }` tanpa sesi, 404 kalau bukan milik toko, `Cache-Control: no-store`.

## Cara agen berjalan

1. `simpanPeriksa` membuat analisis "berjalan" + 6 langkah "menunggu". Action menjadwalkan `jalankanAnalisis` dengan `after()` dari `next/server`, jadi respons (redirect) tidak menunggu agen.
2. `jalankanAnalisis` membangun `konteks.selesai` dari langkah yang sudah selesai, membuat alat dengan `buatAlatAgen({ repo, tokoId, analisisId, pengumumanId })` (`src/server/tools/alat.ts`), lalu memanggil `getAI().jalankanAgen(konteks, alat)`.
3. Tiap alat: cek urutan (tolak kalau langkah sebelumnya belum selesai atau langkah ini sudah selesai) → langkah "berjalan" → kerja → "selesai" dengan ringkasan dan hasil. Ringkasan: "Fashion 8% ke 15%", "92 hari, memenuhi tiga bulan" / "N hari, kurang dari tiga bulan" / "Tanggal tidak lengkap", "5 dari 20 produk", "3 rugi, 2 masih untung", "4 pilihan dibandingkan" / "Tidak ada yang perlu dibandingkan", "3 usulan siap" / "Tidak ada usulan".
4. Sukses: analisis "selesai", pengumuman "dihitung". Error apa pun: langkah yang "berjalan" (atau langkah pertama yang belum selesai) jadi "gagal" dengan ringkasan "Gagal", analisis "gagal".
5. `cobaLagi`: langkah gagal kembali "menunggu", analisis "berjalan", agen dijalankan lagi mulai dari langkah itu.
6. Satu analisis tidak dijalankan dua kali bersamaan dalam satu proses.

Catatan: `after()` berjalan di proses server yang sama (best-effort). Dengan repo in-memory ini cukup; deploy serverless sebaiknya memakai antrean kerja.

Uji gagal: `AI_PALSU_GAGAL_LANGKAH=4` di `.env`.

## Test

`npx vitest run src/server` (jalankan dari PowerShell). Test service memakai repo memory (`resetDb`) dan AI palsu tanpa jeda (`vi.mock("@/server/ai")`); service menerima `jadwalkan` opsional sehingga test memanggil `jalankanAnalisis` langsung.
