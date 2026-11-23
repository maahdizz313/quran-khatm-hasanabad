import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "یادمان ۱۴ شهید والامقام حسن‌آباد خالصه",
  description:
    "زندگینامه، وصیت‌نامه، تصاویر و نواهای یادمان ۱۴ شهید سرافراز حسن‌آباد خالصه - پایگاه بسیج شهیدان حسن‌آباد خالصه",
  alternates: {
    canonical: "https://khatmshahidan.apps.teh11.abrhapaas.com/shohada",
  },
};

export default function ShohadaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
