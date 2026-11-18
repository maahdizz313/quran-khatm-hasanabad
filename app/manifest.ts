import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "آیه به آیه تا آسمان • ختم قرآن کریم",
    short_name: "ختم قرآن",
    description: "پویش ختم آیه‌ای قرآن کریم • پایگاه بسیج شهیدان حسن‌آباد خالصه",
    start_url: "/",
    display: "standalone",
    background_color: "#090215",
    theme_color: "#090215",
    dir: "rtl",
    lang: "fa",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}