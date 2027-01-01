import type { TextareaHTMLAttributes } from "react";
import { ariaSalah, kelasField } from "./kelasField";

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  salah?: boolean;
}

export function TextArea({ salah = false, className = "", ...sisa }: TextAreaProps) {
  return (
    <textarea
      {...sisa}
      {...ariaSalah(sisa.id, salah, sisa["aria-describedby"])}
      className={`${kelasField(salah)} min-h-28 py-2.5 leading-relaxed ${className}`}
    />
  );
}
