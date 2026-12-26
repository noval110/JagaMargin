// Halaman sementara untuk memeriksa tampilan komponen. Hapus sebelum rilis.

import {
  AppHeader,
  BatangUntung,
  Field,
  IkonProduk,
  Input,
  JudulHalaman,
  Kartu,
  KotakPesan,
  LabelHarga,
  LegendaBatang,
  Logo,
  Select,
  TextArea,
  Tombol,
  TombolLink,
  Wadah,
} from "@/components";

const TARIF_15 = [
  { nama: "Celana chino", potongan: 14250, biayaProses: 1250, untung: -2500 },
  { nama: "Kaus kaki", potongan: 1800, biayaProses: 1250, untung: -550 },
  { nama: "Kaos polos katun", potongan: 4500, biayaProses: 1250, untung: -250 },
  { nama: "Kemeja flanel", potongan: 18000, biayaProses: 1250, untung: 2750 },
  { nama: "Topi kanvas", potongan: 6750, biayaProses: 1250, untung: 7000 },
];

const TARIF_8 = [
  { nama: "Celana chino", potongan: 7600, biayaProses: 1250, untung: 4150 },
  { nama: "Kaus kaki", potongan: 960, biayaProses: 1250, untung: 290 },
  { nama: "Kaos polos katun", potongan: 2400, biayaProses: 1250, untung: 1850 },
  { nama: "Kemeja flanel", potongan: 9600, biayaProses: 1250, untung: 11150 },
  { nama: "Topi kanvas", potongan: 3600, biayaProses: 1250, untung: 10150 },
];

const IKON = ["celana", "kauskaki", "kaos", "kemeja", "topi", "botol", "sabun", "buku", null];

async function keluar() {
  "use server";
}

export default function HalamanKomponen() {
  return (
    <div className="min-h-screen bg-latar pb-16">
      <AppHeader namaToko="Toko Contoh" aksiKeluar={keluar} />
      <Wadah>
        <div className="pt-10">
          <JudulHalaman
            judul="Komponen JagaMargin"
            subjudul="Halaman sementara untuk memeriksa sistem desain."
            aksi={<Tombol varian="sekunder">Aksi</Tombol>}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Kartu className="p-6">
            <h2 className="mb-4 font-judul text-2xl font-bold">Tarif 15%</h2>
            <div className="mb-5">
              <LegendaBatang />
            </div>
            <div className="flex flex-col gap-5">
              {TARIF_15.map((p) => (
                <BatangUntung key={p.nama} {...p} />
              ))}
            </div>
          </Kartu>
          <Kartu className="p-6">
            <h2 className="mb-4 font-judul text-2xl font-bold">Tarif 8%</h2>
            <div className="mb-5">
              <LegendaBatang />
            </div>
            <div className="flex flex-col gap-5">
              {TARIF_8.map((p) => (
                <BatangUntung key={p.nama} {...p} tinggi="tebal" />
              ))}
            </div>
          </Kartu>
          <Kartu tebal className="p-6">
            <h2 className="mb-4 font-judul text-2xl font-bold">Kasus tepi</h2>
            <div className="flex flex-col gap-5">
              <BatangUntung nama="Modal ≥ harga" potongan={500} biayaProses={1250} untung={-3000} />
              <BatangUntung nama="Potongan sendiri lewat batas" potongan={9000} biayaProses={1250} untung={-4000} />
              <BatangUntung potongan={2000} biayaProses={1250} untung={500} label={false} />
            </div>
          </Kartu>
          <Kartu className="flex flex-col gap-4 p-6">
            <div className="flex items-center gap-6">
              <Logo />
              <Logo ukuran="besar" href="/" />
            </div>
            <div className="flex flex-wrap gap-3">
              {IKON.map((g) => (
                <IkonProduk key={g ?? "kosong"} gambar={g} nama="Jaket hoodie" />
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              {IKON.slice(0, 4).map((g) => (
                <IkonProduk key={g ?? "kosong"} gambar={g} nama="Jaket" ukuran="sedang" />
              ))}
            </div>
          </Kartu>
        </div>

        <h2 className="mt-10 mb-4 font-judul text-2xl font-bold">Toko</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
          {[
            { g: "celana", n: "Celana chino", h: 102000, l: 95000, b: true },
            { g: "kauskaki", n: "Kaus kaki", h: 12000 },
            { g: "kaos", n: "Kaos polos katun", h: 33000, l: 30000, b: true },
            { g: "kemeja", n: "Kemeja flanel", h: 120000 },
            { g: null, n: "Jaket hoodie", h: 150000 },
          ].map((p) => (
            <Kartu key={p.n} className="flex flex-col gap-3 p-3">
              <IkonProduk gambar={p.g} nama={p.n} ukuran="besar" />
              <p className="text-sm font-semibold">{p.n}</p>
              <div>
                <LabelHarga harga={p.h} hargaLama={p.l} baru={p.b} />
              </div>
            </Kartu>
          ))}
        </div>

        <h2 className="mt-10 mb-4 font-judul text-2xl font-bold">Tombol</h2>
        <div className="flex flex-wrap gap-3">
          <Tombol>Utama</Tombol>
          <Tombol varian="sekunder">Sekunder</Tombol>
          <Tombol varian="kuning">Kuning</Tombol>
          <Tombol varian="bahaya">Coba lagi langkah 4</Tombol>
          <Tombol varian="garis-putus">Atau pilih berkas PDF</Tombol>
          <Tombol sedangMemproses teksMemproses="Membaca…">
            Baca dengan AI
          </Tombol>
          <TombolLink href="/usulan" varian="sekunder">
            Tautan tombol
          </TombolLink>
        </div>
        <div className="mt-3 max-w-sm">
          <Tombol penuh>Masuk</Tombol>
        </div>
        <div className="mt-3 rounded-md bg-hitam p-6" data-gelap>
          <Tombol varian="kuning">Coba demo</Tombol>
        </div>

        <h2 className="mt-10 mb-4 font-judul text-2xl font-bold">Kotak pesan</h2>
        <div className="flex flex-col gap-3">
          <KotakPesan jenis="info">Jeda pemberitahuan 92 hari, sudah memenuhi batas tiga bulan.</KotakPesan>
          <KotakPesan jenis="peringatan">Jeda pemberitahuan 60 hari, kurang dari tiga bulan.</KotakPesan>
          <KotakPesan jenis="error" judul="Ini sepertinya bukan pengumuman biaya.">
            AI tidak menemukan tarif atau potongan di teks ini. Tidak ada data yang disimpan.
          </KotakPesan>
          <KotakPesan
            jenis="kuning"
            judul="AI berhenti di sini."
            aksi={<TombolLink href="/usulan">Lihat 3 usulan</TombolLink>}
          >
            Sekarang giliranmu memutuskan.
          </KotakPesan>
        </div>

        <h2 className="mt-10 mb-4 font-judul text-2xl font-bold">Form</h2>
        <Kartu className="grid max-w-xl gap-4 p-6">
          <Field label="Nama produk" htmlFor="nama">
            <Input id="nama" placeholder="Misalnya jaket hoodie" />
          </Field>
          <Field label="Kategori" htmlFor="kategori">
            <Select id="kategori" defaultValue="Fashion">
              <option>Fashion</option>
              <option>Rumah tangga</option>
            </Select>
          </Field>
          <Field label="Harga baru (Rp)" htmlFor="harga">
            <Input id="harga" besar inputMode="numeric" defaultValue="102.000" />
          </Field>
          <Field label="Modal (Rp)" htmlFor="modal" error="Modal harus bilangan bulat lebih dari 0.">
            <Input id="modal" salah inputMode="numeric" />
          </Field>
          <Field label="Isi pengumuman" htmlFor="isi">
            <TextArea id="isi" placeholder="Tempel pengumuman dari Seller Center, email, atau grup seller" />
          </Field>
        </Kartu>
      </Wadah>
    </div>
  );
}
