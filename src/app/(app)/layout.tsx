import { aksiKeluar } from "@/app/_aksi/akun";
import { AppHeader } from "@/components/AppHeader";
import { butuhSesi } from "@/server/auth";
import { getNamaToko } from "@/server/services/akun";
import { getJumlahMenunggu } from "@/server/services/usulan";

export default async function LayoutAplikasi({ children }: { children: React.ReactNode }) {
  const sesi = await butuhSesi();
  const [namaToko, jumlahMenunggu] = await Promise.all([
    getNamaToko(sesi.tokoId),
    getJumlahMenunggu(sesi.tokoId),
  ]);
  return (
    <>
      <AppHeader namaToko={namaToko} aksiKeluar={aksiKeluar} jumlahMenunggu={jumlahMenunggu} />
      <main className="bg-latar min-h-screen">{children}</main>
    </>
  );
}
