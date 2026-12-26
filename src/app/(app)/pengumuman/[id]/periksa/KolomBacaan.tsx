import type { ReactNode } from "react";

/**
 * Varian lokal Field dengan label mono kapital. Id pesan error tetap `${htmlFor}-error`
 * karena Input dengan prop `salah` merujuk id itu lewat aria-describedby.
 */
export function KolomBacaan({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label
        htmlFor={htmlFor}
        className="font-mono text-[11.5px] font-medium tracking-[0.06em] text-reduptua uppercase"
      >
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-sm font-medium text-merah">
          {error}
        </p>
      )}
    </div>
  );
}
