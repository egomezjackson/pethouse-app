import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Pet House Team",
    short_name: "Pet House",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#0088ff",
    theme_color: "#0088ff",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
