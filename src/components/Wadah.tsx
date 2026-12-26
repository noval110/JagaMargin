import type { ReactNode } from "react";

/** Lebar konten maks 1180px; padding 20px HP, 48px desktop. */
export function Wadah({ children }: { children: ReactNode }) {
  return <div className="mx-auto box-content max-w-[1180px] px-5 sm:px-12">{children}</div>;
}
