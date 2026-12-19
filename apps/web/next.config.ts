import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Les pages de MOZART dépendent de la session : pas de Cache Components.
  // partialPrefetching exige cacheComponents, il est donc retiré lui aussi.
  cacheComponents: false,
  experimental: {
    serverActions: {
      // Import d'un livre : 2 Mo de texte, plus l'enveloppe multipart.
      bodySizeLimit: "3mb",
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
