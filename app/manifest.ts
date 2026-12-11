import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "نورا | ختم قرآن و یادمان شهدای حسن‌آباد خالصه",
    short_name: "نورا - ختم قرآن",
    description:
      "سامانه ختم آیه‌ای قرآن کریم، تقویم و یادمان ۱۴ شهید والامقام حسن‌آباد خالصه و بازی سفیران",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    dir: "rtl",
    lang: "fa",
    background_color: "#090215",
    theme_color: "#090215",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
    shortcuts: [
      {
        name: "قرائت آیه قرآن",
        short_name: "ختم قرآن",
        url: "/",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "یادمان ۱۴ شهید حسن‌آباد خالصه",
        short_name: "یادمان شهدا",
        url: "/shohada",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "بازی سفیران",
        short_name: "سفیران",
        url: "/safiran",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}