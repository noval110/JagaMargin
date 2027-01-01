import { describe, expect, it } from "vitest";
import { cocokSandi, hashSandi } from "./sandi";

describe("sandi", () => {
  it("hash berformat scrypt dan cocok dengan sandi aslinya", () => {
    const h = hashSandi("demo12345");
    expect(h).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]+$/);
    expect(cocokSandi("demo12345", h)).toBe(true);
    expect(cocokSandi("salah", h)).toBe(false);
  });

  it("salt acak membuat hash berbeda", () => {
    expect(hashSandi("x")).not.toBe(hashSandi("x"));
  });

  it("hash berformat salah dianggap tidak cocok", () => {
    expect(cocokSandi("x", "")).toBe(false);
    expect(cocokSandi("x", "bcrypt$aa$bb")).toBe(false);
    expect(cocokSandi("x", "scrypt$zz$bb")).toBe(false);
  });
});
