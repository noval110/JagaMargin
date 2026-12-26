import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components sengaja tidak dipakai: semua halaman membaca sesi dan data
  // yang berubah tiap aksi seller, jadi render dinamis biasa lebih sederhana.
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
