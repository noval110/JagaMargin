import type { AI } from "./contract";
import { buatAIPalsu } from "./palsu";

let ai: AI | undefined;

/**
 * AI yang dipakai backend. Saat ini selalu AI palsu karena AI asli belum ada.
 * Tim AI: kalau process.env.AI_API_KEY terisi, kembalikan implementasi asli di sini.
 * Lihat docs/kontrak-ai.md.
 */
export function getAI(): AI {
  ai ??= buatAIPalsu();
  return ai;
}
