// Gaya bersama Input, Select, TextArea.

export function kelasField(salah: boolean): string {
  return (
    "w-full rounded-sm border bg-white px-3 text-[15px] text-hitam placeholder:text-redup " +
    "disabled:cursor-not-allowed disabled:bg-latar disabled:text-redup " +
    (salah ? "border-merah" : "border-batas focus:border-hitam")
  );
}

/** aria untuk field yang salah; merujuk id pesan error dari Field. */
export function ariaSalah(id: string | undefined, salah: boolean, describedBy: string | undefined) {
  if (!salah) return { "aria-describedby": describedBy };
  return {
    "aria-invalid": true,
    "aria-describedby": describedBy ?? (id ? `${id}-error` : undefined),
  };
}
