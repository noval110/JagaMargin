import { buatAIAsli } from "./asli";
import type { AI } from "./contract";
import { buatAIPalsu } from "./palsu";

let ai: AI | undefined;

/** AI yang dipakai backend: Gemini kalau AI_API_KEY terisi, AI palsu kalau kosong. */
export function getAI(): AI {
  ai ??= process.env.AI_API_KEY ? buatAIAsli() : buatAIPalsu();
  return ai;
}
