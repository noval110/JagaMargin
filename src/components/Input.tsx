import type { InputHTMLAttributes } from "react";
import { ariaSalah, kelasField } from "./kelasField";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Angka besar Barlow untuk input harga. */
  besar?: boolean;
  salah?: boolean;
}

export function Input({ besar = false, salah = false, className = "", ...sisa }: InputProps) {
  return (
    <input
      {...sisa}
      {...ariaSalah(sisa.id, salah, sisa["aria-describedby"])}
      className={`${kelasField(salah)} ${
        besar ? "h-14 font-judul text-[28px] font-bold" : "h-11"
      } ${className}`}
    />
  );
}
