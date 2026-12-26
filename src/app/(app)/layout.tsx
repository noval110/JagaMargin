import { aksiKeluar } from "@/app/_aksi/akun";
import { AppHeader } from "@/components/AppHeader";
import { butuhSesi } from "@/server/auth";
import { getNamaToko } from "@/server/services/akun";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const sesi = await butuhSesi();
  const namaToko = await getNamaToko(sesi.tokoId);
  return (
    <>
      <AppHeader namaToko={namaToko} aksiKeluar={aksiKeluar} />
      <main className="bg-latar min-h-screen">{children}</main>
    </>
  );
}
