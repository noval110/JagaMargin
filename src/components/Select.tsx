import type { SelectHTMLAttributes } from "react";
import { ariaSalah, kelasField } from "./kelasField";

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  salah?: boolean;
}

export function Select({ salah = false, className = "", children, ...sisa }: SelectProps) {
  return (
    <select
      {...sisa}
      {...ariaSalah(sisa.id, salah, sisa["aria-describedby"])}
      className={`${kelasField(salah)} h-11 ${className}`}
    >
      {children}
    </select>
  );
}
