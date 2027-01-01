import type { ReactNode } from "react";

interface KartuProps {
  children: ReactNode;
  className?: string;
  tebal?: boolean;
}

/** Tanpa padding bawaan: atur lewat className supaya tabel bisa menempel ke tepi kartu. */
export function Kartu({ children, className = "", tebal = false }: KartuProps) {
  return (
    <div
      className={`rounded-md bg-white ${tebal ? "border-[1.5px] border-hitam" : "border border-garis"} ${className}`}
    >
      {children}
    </div>
  );
}
