import type { ReactNode } from "react";

interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  error?: string;
  children: ReactNode;
}

/**
 * Pesan error diberi id `${htmlFor}-error`. Input/Select/TextArea dengan prop `salah`
 * otomatis merujuk id itu lewat aria-describedby.
 */
export function Field({ label, htmlFor, error, children }: FieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold text-hitam">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-sm text-merah">
          {error}
        </p>
      )}
    </div>
  );
}
