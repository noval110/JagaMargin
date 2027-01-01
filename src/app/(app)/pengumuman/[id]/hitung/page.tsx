import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Wadah } from "@/components";
import { butuhSesi } from "@/server/auth";
import { analisisTerbaru, getAnalisis } from "@/server/services/analisis";
import { isTidakDitemukan } from "@/server/services/galat";
import { LayarHitung } from "./LayarHitung";

export const metadata: Metadata = { title: "AI menghitung — JagaMargin" };

export default async function HalamanHitung({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  const pengumumanId = Number(id);
  const sesi = await butuhSesi();

  let detail;
  try {
    const analisis = await analisisTerbaru(sesi.tokoId, pengumumanId);
    if (!analisis) redirect(`/pengumuman/${pengumumanId}/periksa`);
    detail = await getAnalisis(sesi.tokoId, analisis.id);
  } catch (e) {
    if (isTidakDitemukan(e)) notFound();
    throw e;
  }

  return (
    <Wadah>
      <div className="py-8 sm:py-12">
        <LayarHitung awal={detail} />
      </div>
    </Wadah>
  );
}
