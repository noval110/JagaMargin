"use client";

import { useFormStatus } from "react-dom";
import { Tombol, type VarianTombol } from "@/components";
import { aksiCobaDemo } from "@/app/_aksi/akun";

interface TombolCobaDemoProps {
  varian?: VarianTombol;
  penuh?: boolean;
}

function Kirim({ varian, penuh }: TombolCobaDemoProps) {
  const { pending } = useFormStatus();
  return (
    <Tombol
      type="submit"
      varian={varian}
      penuh={penuh}
      sedangMemproses={pending}
      teksMemproses="Menyiapkan toko contoh…"
    >
      Coba demo
    </Tombol>
  );
}

export function TombolCobaDemo({ varian = "utama", penuh = false }: TombolCobaDemoProps) {
  return (
    <form action={aksiCobaDemo} className={penuh ? "w-full" : undefined}>
      <Kirim varian={varian} penuh={penuh} />
    </form>
  );
}
