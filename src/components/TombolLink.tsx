import Link from "next/link";
import type { ComponentProps } from "react";
import { kelasTombol, type VarianTombol } from "./Tombol";

type TombolLinkProps = ComponentProps<typeof Link> & {
  varian?: VarianTombol;
  penuh?: boolean;
};

export function TombolLink({ varian = "utama", penuh = false, className = "", ...sisa }: TombolLinkProps) {
  return <Link {...sisa} className={`${kelasTombol(varian, penuh)} ${className}`} />;
}
