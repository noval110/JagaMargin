import { bacaSesi } from "@/server/auth";
import { getAnalisis } from "@/server/services/analisis";
import { isTidakDitemukan } from "@/server/services/galat";

const TANPA_CACHE = { "Cache-Control": "no-store" };

/** Status analisis untuk polling layar hitung. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const sesi = await bacaSesi();
  if (!sesi) return Response.json({ error: "Belum masuk." }, { status: 401, headers: TANPA_CACHE });

  const { id } = await ctx.params;
  const analisisId = Number(id);
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(analisisId)) {
    return Response.json({ error: "Tidak ditemukan." }, { status: 404, headers: TANPA_CACHE });
  }
  try {
    return Response.json(await getAnalisis(sesi.tokoId, analisisId), { headers: TANPA_CACHE });
  } catch (e) {
    if (isTidakDitemukan(e)) {
      return Response.json({ error: "Tidak ditemukan." }, { status: 404, headers: TANPA_CACHE });
    }
    console.error(`GET /api/analisis/${id}:`, e);
    return Response.json({ error: "Terjadi kesalahan." }, { status: 500, headers: TANPA_CACHE });
  }
}
