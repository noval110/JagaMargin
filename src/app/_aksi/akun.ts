"use server";

// STUB dari koordinator: signature sudah final, isi diganti agent backend.

export interface StateMasuk {
  error?: string;
  errorKolom?: { email?: string; sandi?: string };
}

/** Form field: "email", "sandi". Sukses: buat sesi lalu redirect("/ringkasan"). */
export async function aksiMasuk(_prev: StateMasuk, _form: FormData): Promise<StateMasuk> {
  return { error: "Belum tersedia." };
}

/** Buat toko demo + sesi, lalu redirect("/ringkasan"). */
export async function aksiCobaDemo(): Promise<void> {
  throw new Error("Belum tersedia.");
}

/** Hapus sesi lalu redirect("/"). */
export async function aksiKeluar(): Promise<void> {
  throw new Error("Belum tersedia.");
}
