import { describe, expect, it } from "vitest";
import {
  formatPersen,
  formatRupiah,
  formatTanggal,
  formatUntung,
  formatWaktuRiwayat,
  hariIniWIB,
  parsePersen,
  parseRupiah,
} from "./format";

describe("format", () => {
  it("formatRupiah", () => {
    expect(formatRupiah(1850)).toBe("Rp1.850");
    expect(formatRupiah(102000)).toBe("Rp102.000");
    expect(formatRupiah(-250)).toBe("-Rp250");
    expect(formatRupiah(0)).toBe("Rp0");
  });

  it("formatUntung", () => {
    expect(formatUntung(-2500)).toBe("rugi Rp2.500");
    expect(formatUntung(4150)).toBe("untung Rp4.150");
    expect(formatUntung(0)).toBe("untung Rp0");
  });

  it("formatPersen", () => {
    expect(formatPersen(8)).toBe("8%");
    expect(formatPersen(2.5)).toBe("2,5%");
  });

  it("formatTanggal", () => {
    expect(formatTanggal("2027-01-01")).toBe("1 Januari 2027");
  });

  it("formatWaktuRiwayat dalam WIB", () => {
    expect(formatWaktuRiwayat("2026-12-25T12:42:00.000Z")).toBe("25 Des 19.42");
  });

  it("hariIniWIB", () => {
    expect(hariIniWIB(new Date("2026-12-24T20:00:00Z"))).toBe("2026-12-25");
  });

  it("parseRupiah", () => {
    expect(parseRupiah("102.000")).toBe(102000);
    expect(parseRupiah("Rp102.000")).toBe(102000);
    expect(parseRupiah("abc")).toBeNull();
    expect(parseRupiah("-5")).toBeNull();
  });

  it("parsePersen", () => {
    expect(parsePersen("8%")).toBe(8);
    expect(parsePersen("2,5")).toBe(2.5);
    expect(parsePersen("101")).toBeNull();
  });
});
