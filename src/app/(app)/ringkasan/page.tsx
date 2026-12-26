// SEMENTARA: hanya untuk menguji alur login. Diganti layar Ringkasan oleh agent layar.

import { butuhSesi } from "@/server/auth";
import { getRingkasan } from "@/server/services/ringkasan";

export default async function HalamanRingkasan() {
  const sesi = await butuhSesi();
  const data = await getRingkasan(sesi.tokoId);
  return <pre className="overflow-x-auto p-6 text-xs">{JSON.stringify(data, null, 2)}</pre>;
}
