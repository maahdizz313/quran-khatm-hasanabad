import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#065f46",
};

export const metadata: Metadata = {
  title: "ختم آیه‌ای قرآن کریم | حسن‌آباد خالصه",
  description:
    "سامانه مشارکت عمومی در ختم آیه‌ای قرآن کریم - پایگاه بسیج شهیدان حسن‌آباد خالصه",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-[#fbf9f3] font-sans text-slate-800 selection:bg-emerald-200 selection:text-emerald-950">
        {children}
      </body>
    </html>
  );
}