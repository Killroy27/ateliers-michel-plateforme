import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Application entièrement authentifiée : rendu à la requête, pas de Cache Components.
  serverExternalPackages: ["better-sqlite3", "@react-pdf/renderer"],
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
