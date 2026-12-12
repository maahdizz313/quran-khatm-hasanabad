import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ir.hasanabad.noora",
  appName: "نورا - ختم قرآن و شهدا",
  webDir: "capacitor-www",
  server: {
    url: "https://quran-khatm-hasanabad.onrender.com",
    errorPath: "index.html",
    cleartext: false,
    allowNavigation: [
      "quran-khatm-hasanabad.onrender.com",
      "*.onrender.com",
      "khatmshahidan.apps.teh11.abrhapaas.com",
      "*.abrhapaas.com",
    ],
  },
  android: {
    backgroundColor: "#090215",
    allowMixedContent: false,
  },
};

export default config;