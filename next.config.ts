import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components sengaja tidak dipakai: semua halaman membaca sesi dan data
  // yang berubah tiap aksi seller, jadi render dinamis biasa lebih sederhana.
  experimental: {
    serverActions: {
      // Service menolak PDF di atas 5 MB dengan pesan sendiri; batas bawaan 1 MB
      // akan memotongnya lebih dulu. Sisa ruang untuk overhead multipart.
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
