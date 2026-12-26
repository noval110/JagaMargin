import type { Akun } from "@/domain/types";
import { getRepo } from "@/server/repo";
import { cocokSandi } from "@/server/sandi";
import { TidakDitemukan } from "./galat";

/** Akun kalau email dan sandi cocok, selain itu null. */
export async function masuk(email: string, sandi: string): Promise<Akun | null> {
  const akun = await getRepo().akun.cariByEmail(email);
  if (!akun) return null;
  return cocokSandi(sandi, akun.passwordHash) ? akun : null;
}

/** Toko demo baru berisi data contoh, beserta akunnya. */
export async function mulaiDemo(): Promise<Akun> {
  const { akun } = await getRepo().demo.buatTokoDemo();
  return akun;
}

/** Nama toko untuk header. */
export async function getNamaToko(tokoId: number): Promise<string> {
  const toko = await getRepo().toko.get(tokoId);
  if (!toko) throw new TidakDitemukan();
  return toko.nama;
}
