import { describe, expect, it } from "vitest";
import { jedaPemberitahuan, sisaHari } from "./jeda";

describe("jedaPemberitahuan", () => {
  it("1 Okt 2026 ke 1 Jan 2027: 92 hari, memenuhi", () => {
    expect(jedaPemberitahuan("2026-10-01", "2027-01-01")).toEqual({ hari: 92, memenuhiTigaBulan: true });
  });

  it("2 Okt 2026 ke 1 Jan 2027: tidak memenuhi", () => {
    expect(jedaPemberitahuan("2026-10-02", "2027-01-01")).toEqual({ hari: 91, memenuhiTigaBulan: false });
  });

  it("tanggal 30 Nov + 3 bulan = akhir Februari", () => {
    expect(jedaPemberitahuan("2026-11-30", "2027-02-28").memenuhiTigaBulan).toBe(true);
    expect(jedaPemberitahuan("2026-11-30", "2027-02-27").memenuhiTigaBulan).toBe(false);
  });
});

describe("sisaHari", () => {
  it("25 Des 2026 WIB ke 1 Jan 2027 = 7", () => {
    expect(sisaHari("2027-01-01", new Date("2026-12-25T12:00:00+07:00"))).toBe(7);
  });

  it("memakai tanggal WIB, bukan UTC", () => {
    // 24 Des 20.00 UTC sudah 25 Des 03.00 WIB.
    expect(sisaHari("2027-01-01", new Date("2026-12-24T20:00:00Z"))).toBe(7);
  });

  it("negatif kalau sudah lewat", () => {
    expect(sisaHari("2026-11-01", new Date("2026-12-25T12:00:00+07:00"))).toBe(-54);
  });
});
