import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const PANJANG_KUNCI = 64;

/** Hash sandi dengan scrypt. Format: "scrypt$<saltHex>$<hashHex>". */
export function hashSandi(sandi: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(sandi, salt, PANJANG_KUNCI);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

/** true kalau sandi cocok dengan hash buatan hashSandi. Hash berformat salah dianggap tidak cocok. */
export function cocokSandi(sandi: string, hash: string): boolean {
  const bagian = hash.split("$");
  if (bagian.length !== 3 || bagian[0] !== "scrypt") return false;
  const [, saltHex, hashHex] = bagian;
  if (!/^[0-9a-f]+$/i.test(saltHex) || !/^[0-9a-f]+$/i.test(hashHex)) return false;
  const harapan = Buffer.from(hashHex, "hex");
  if (harapan.length === 0) return false;
  const hasil = scryptSync(sandi, Buffer.from(saltHex, "hex"), harapan.length);
  return timingSafeEqual(hasil, harapan);
}
