import type { Metadata } from "next";
import "./globals.css";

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
      <body className="min-h-full flex flex-col bg-[#fbf9f3] text-slate-800">
        {children}
      </body>
    </html>
  );
}