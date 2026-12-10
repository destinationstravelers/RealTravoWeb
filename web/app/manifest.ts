import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RealTravo",
    short_name: "RealTravo",
    description: "Find a place. Make a memory.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f8f5",
    theme_color: "#1b4432",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
