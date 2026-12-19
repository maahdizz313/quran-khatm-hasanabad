import OfflineApiBridge from "@/components/OfflineApiBridge";
import NooraSplashIntro from "@/components/NooraSplashIntro";
import AndroidBackHandler from "@/components/AndroidBackHandler";
import AppDownloadBanner from "@/components/AppDownloadBanner";
import DesktopNav from "@/components/DesktopNav";
import type { Metadata, Viewport } from "next";
import InstallPwaBanner from "@/components/InstallPwaBanner";
import BottomNav from "@/components/BottomNav";
import "./globals.css";
import ThemeToggle from "@/components/ThemeToggle";

const SITE_URL = "https://khatmshahidan.apps.teh11.abrhapaas.com";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#06131E",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ختم آیه‌ای قرآن کریم | پایگاه بسیج شهیدان حسن‌آباد خالصه",
    template: "%s | پویش ختم قرآن حسن‌آباد خالصه",
  },
  description:
    "سامانه مشارکت عمومی در ختم آیه‌ای قرآن کریم (نورا | سامانه جامع فرهنگی و مذهبی پایگاه بسیج حسن‌آباد خالصه) و یادمان ۱۴ شهید والامقام حسن‌آباد خالصه - همراه با متن، ترجمه فارسی و تلاوت صوتی.",
  keywords: [
    "ختم قرآن",
    "ختم آیه‌ای قرآن کریم",
    "ختم آنلاین قرآن",
    "ختم همگانی قرآن",
    "حسن آباد خالصه",
    "پایگاه بسیج شهیدان حسن آباد خالصه",
    "یادمان شهدای حسن آباد خالصه",
    "نورا | سامانه جامع فرهنگی و مذهبی پایگاه بسیج حسن‌آباد خالصه",
  ],
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "ختم قرآن",
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
    },
  },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    url: SITE_URL,
    siteName: "پویش ختم آیه‌ای قرآن کریم | حسن‌آباد خالصه",
    title: "ختم آیه‌ای قرآن کریم | پایگاه بسیج شهیدان حسن‌آباد خالصه",
    description:
      "در ثواب ختم همگانی قرآن کریم شریک شوید و با یادمان ۱۴ شهید حسن‌آباد خالصه آشنا شوید.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ختم آیه‌ای قرآن کریم | حسن‌آباد خالصه",
    description:
      "سامانه مشارکت عمومی در ختم آیه‌ای قرآن کریم و یادمان ۱۴ شهید حسن‌آباد خالصه",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "پویش ختم آیه‌ای قرآن کریم - حسن‌آباد خالصه",
    alternateName: "نورا | سامانه جامع فرهنگی و مذهبی پایگاه بسیج حسن‌آباد خالصه",
    url: SITE_URL,
    inLanguage: "fa-IR",
    publisher: {
      "@type": "Organization",
      name: "پایگاه بسیج شهیدان حسن‌آباد خالصه",
    },
  };

  return (
    <html lang="fa" dir="rtl" className="h-full antialiased">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{if(sessionStorage.getItem('noora_intro_played_v1')==='1'){document.documentElement.setAttribute('data-noora-intro-done','1');}var p=location.pathname||'';while(p.length>1&&p.charAt(p.length-1)==='/'){p=p.slice(0,-1);}var isSaf=p==='/safiran'||p.indexOf('/safiran/')===0;var isSho=p==='/shohada'||p.indexOf('/shohada/')===0;if(isSaf){document.documentElement.setAttribute('data-route-safiran','true');}if(isSho){document.documentElement.setAttribute('data-route-shohada','true');}var th=null;try{th=localStorage.getItem('noora_app_theme_mode');}catch(err){}var bg=isSho?'#61523b':(th==='light'?'#E6EEF6':'#06131E');if(window.NooraNative){document.documentElement.setAttribute('data-native-app','true');document.documentElement.style.setProperty('--noora-native-top','0px');if(typeof window.NooraNative.setTopInsetMode==='function'){window.NooraNative.setTopInsetMode(isSaf,bg);}}}catch(e){}",
          }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-[#06131E] font-sans text-slate-100 selection:bg-amber-500 selection:text-white">
        <NooraSplashIntro />
        <OfflineApiBridge />
        <AndroidBackHandler />
        <AppDownloadBanner />
        <div className="flex-1 pb-20"><DesktopNav />
        {children}</div>
        <BottomNav />
        <InstallPwaBanner />
              <ThemeToggle />
      </body>
    </html>
  );
}

