import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ir.hasanabad.noora",
  appName: "نورا - ختم قرآن و شهدا",
  webDir: "capacitor-www",
  server: {
    url: "https://khatmshahidan.apps.teh11.abrhapaas.com",
    cleartext: false,
    allowNavigation: ["khatmshahidan.apps.teh11.abrhapaas.com", "*.abrhapaas.com"],
  },
  android: {
    backgroundColor: "#090215",
    allowMixedContent: false,
  },
};

export default config;