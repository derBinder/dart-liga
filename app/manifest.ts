import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TSG 08 Roth Dart",
    short_name: "TSG Dart",
    lang: "de",
    start_url: "/",
    display: "standalone",
    theme_color: "#DC0D15",
    background_color: "#ffffff",
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
