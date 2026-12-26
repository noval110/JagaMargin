"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import type { Akun } from "@/domain/types";
import { buatSesi, hapusSesi } from "@/server/auth";
import { masuk, mulaiDemo } from "@/server/services/akun";

export interface StateMasuk {
  error?: string;
  errorKolom?: { email?: string; sandi?: string };
  /** Email yang tadi dikirim, untuk mengisi ulang form. Sandi tidak pernah dikembalikan. */
  email?: string;
}

const skemaMasuk = z.object({
  email: z.string().trim().min(1, "Isi email dulu.").max(200, "Email terlalu panjang."),
  sandi: z.string().min(1, "Isi kata sandi dulu.").max(200, "Kata sandi terlalu panjang."),
});

const teks = (v: FormDataEntryValue | null) => (typeof v === "string" ? v : "");

/** Form field: "email", "sandi". Sukses: buat sesi lalu redirect("/ringkasan"). */
export async function aksiMasuk(_prev: StateMasuk, form: FormData): Promise<StateMasuk> {
  const email = teks(form.get("email")).trim();
  const cek = skemaMasuk.safeParse({ email, sandi: teks(form.get("sandi")) });
  if (!cek.success) {
    const errorKolom: StateMasuk["errorKolom"] = {};
    for (const issue of cek.error.issues) {
      const kolom = issue.path[0];
      if ((kolom === "email" || kolom === "sandi") && !errorKolom[kolom]) errorKolom[kolom] = issue.message;
    }
    return { errorKolom, email };
  }

  let akun: Akun | null;
  try {
    akun = await masuk(cek.data.email, cek.data.sandi);
    if (akun) await buatSesi(akun);
  } catch (e) {
    console.error("Gagal masuk:", e);
    return { error: "Terjadi kesalahan. Coba lagi sebentar lagi.", email };
  }
  if (!akun) return { error: "Email atau kata sandi salah.", email };
  redirect("/ringkasan");
}

/** Buat toko demo + sesi, lalu redirect("/ringkasan"). */
export async function aksiCobaDemo(): Promise<void> {
  const akun = await mulaiDemo();
  await buatSesi(akun);
  redirect("/ringkasan");
}

/** Hapus sesi lalu redirect("/"). */
export async function aksiKeluar(): Promise<void> {
  await hapusSesi();
  redirect("/");
}
