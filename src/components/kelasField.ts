// Gaya bersama Input, Select, TextArea.

/** `kuat`: border 2px hitam untuk input harga besar. */
export function kelasField(salah: boolean, kuat = false): string {
  return (
    `w-full rounded-sm bg-white px-3.5 text-[15px] text-hitam placeholder:text-redup ${kuat ? "border-2" : "border"} ` +
    "disabled:cursor-not-allowed disabled:border-garis disabled:bg-latar disabled:text-redup " +
    (salah ? "border-merah" : kuat ? "border-hitam" : "border-batas focus:border-hitam")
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
