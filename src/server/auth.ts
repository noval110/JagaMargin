// Sesi login: JWT HS256 di cookie httpOnly. Hanya dipakai di server.

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Akun } from "@/domain/types";
import { getRepo } from "@/server/repo";

export interface Sesi {
  akunId: number;
  tokoId: number;
  namaTampil: string;
}

const NAMA_COOKIE = "jm_sesi";
const UMUR_DETIK = 7 * 24 * 60 * 60;
// Hanya untuk pengembangan lokal; production menolak jalan tanpa SESSION_SECRET.
const KUNCI_DEV = "jagamargin-kunci-pengembangan-jangan-dipakai-di-production";

let sudahPeringatkan = false;

function kunci(): Uint8Array {
  const rahasia = process.env.SESSION_SECRET ?? "";
  if (process.env.NODE_ENV === "production") {
    if (rahasia.length < 32) throw new Error("SESSION_SECRET wajib diisi minimal 32 karakter di production.");
    return new TextEncoder().encode(rahasia);
  }
  if (!rahasia) {
    if (!sudahPeringatkan) {
      console.warn("SESSION_SECRET kosong, memakai kunci pengembangan tetap. Jangan dipakai di production.");
      sudahPeringatkan = true;
    }
    return new TextEncoder().encode(KUNCI_DEV);
  }
  return new TextEncoder().encode(rahasia);
}

/** Membuat token dan menyimpannya di cookie. Hanya di Server Action atau Route Handler. */
export async function buatSesi(akun: Akun): Promise<void> {
  const token = await new SignJWT({
    akunId: akun.id,
    tokoId: akun.tokoId,
    namaTampil: akun.namaTampil,
    sesiNonce: akun.sesiNonce,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${UMUR_DETIK}s`)
    .sign(kunci());
  const toko = await cookies();
  toko.set(NAMA_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: UMUR_DETIK,
  });
}

/** Sesi dari cookie, atau null kalau tidak ada, tidak sah, kedaluwarsa, atau akunnya sudah tidak ada. */
export const bacaSesi = cache(async (): Promise<Sesi | null> => {
  const token = (await cookies()).get(NAMA_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, kunci(), { algorithms: ["HS256"] });
    const { akunId, tokoId, sesiNonce } = payload;
    if (typeof akunId !== "number" || typeof tokoId !== "number" || typeof sesiNonce !== "string") return null;
    // Data in-memory hilang saat server restart dan id dipakai ulang, jadi token lama bisa menunjuk
    // akun yang sudah tidak ada atau akun lain dengan id sama; nonce acak membedakannya.
    const akun = await getRepo().akun.get(akunId);
    if (!akun || akun.tokoId !== tokoId || akun.sesiNonce !== sesiNonce) return null;
    return { akunId: akun.id, tokoId: akun.tokoId, namaTampil: akun.namaTampil };
  } catch {
    return null;
  }
});

/** Sesi wajib ada; kalau tidak, arahkan ke /masuk. */
export async function butuhSesi(): Promise<Sesi> {
  const sesi = await bacaSesi();
  if (!sesi) redirect("/masuk");
  return sesi;
}

export async function hapusSesi(): Promise<void> {
  (await cookies()).delete(NAMA_COOKIE);
}
