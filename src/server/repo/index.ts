import type { Repo } from "./contract";
import { buatRepoMemory } from "./memory";

let repo: Repo | undefined;

/**
 * Repo yang dipakai seluruh backend.
 * Tim database: kalau DATABASE_URL terisi, kembalikan implementasi database di sini.
 * Lihat docs/kontrak-data.md.
 */
export function getRepo(): Repo {
  repo ??= buatRepoMemory();
  return repo;
}
