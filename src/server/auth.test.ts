import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRepo } from "@/server/repo";
import { resetDb } from "@/server/repo/memory";

const kue = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (nama: string) => (kue.has(nama) ? { name: nama, value: kue.get(nama)! } : undefined),
    set: (nama: string, nilai: string) => void kue.set(nama, nilai),
    delete: (nama: string) => void kue.delete(nama),
  }),
}));
vi.mock("next/navigation", () => ({
  redirect: () => {
    throw new Error("redirect");
  },
}));
// cache() React hanya berlaku per request di server; di test cukup fungsi biasa.
vi.mock("react", async (asli) => ({ ...(await asli<typeof import("react")>()), cache: <T>(f: T) => f }));

const { bacaSesi, buatSesi } = await import("./auth");

beforeEach(() => {
  kue.clear();
  resetDb();
});

describe("sesi", () => {
  it("token sah untuk akun yang membuatnya", async () => {
    const akun = (await getRepo().akun.get(1))!;
    await buatSesi(akun);
    expect(await bacaSesi()).toEqual({ akunId: 1, tokoId: 1, namaTampil: "Pemilik toko" });
  });

  it("token lama tidak berlaku untuk akun baru dengan id sama sesudah data di-reset", async () => {
    await buatSesi((await getRepo().akun.get(1))!);
    // Seperti server restart: repo memory dibuat ulang dan id 1 dipakai lagi.
    resetDb();
    expect((await getRepo().akun.get(1))?.tokoId).toBe(1);
    expect(await bacaSesi()).toBeNull();
  });

  it("token akun demo tidak menempel ke akun demo lain yang mendapat id sama", async () => {
    const { akun } = await getRepo().demo.buatTokoDemo();
    await buatSesi(akun);
    expect((await bacaSesi())?.akunId).toBe(akun.id);
    resetDb();
    const lain = await getRepo().demo.buatTokoDemo();
    expect(lain.akun.id).toBe(akun.id);
    expect(await bacaSesi()).toBeNull();
  });
});
