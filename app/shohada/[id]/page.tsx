import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MARTYRS } from "@/lib/martyrs";
import MartyrOnlineImg from "@/components/MartyrOnlineImg";

const SITE_URL = "https://khatmshahidan.apps.teh11.abrhapaas.com";

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
  return MARTYRS.map((martyr) => ({
    id: String(martyr.id),
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const martyr = MARTYRS.find((m) => m.id === Number(id));

  if (!martyr) {
    return {
      title: "شهید یافت نشد",
    };
  }

  const description = `${martyr.name} (${martyr.title ?? "شهید والامقام"}) - تاریخ شهادت: ${martyr.martyrdomDate} در ${martyr.martyrdomPlace}. ${martyr.biography.slice(0, 145)}...`;

  return {
    title: `${martyr.name} | یادمان شهدای حسن‌آباد خالصه`,
    description,
    keywords: [
      martyr.name,
      "شهدای حسن آباد خالصه",
      "یادمان شهدای حسن آباد خالصه",
      martyr.martyrdomPlace,
      martyr.operation ?? "دفاع مقدس",
      "ختم قرآن هدیه به شهدا",
    ],
    alternates: {
      canonical: `${SITE_URL}/shohada/${martyr.id}`,
    },
    openGraph: {
      type: "article",
      locale: "fa_IR",
      url: `${SITE_URL}/shohada/${martyr.id}`,
      title: `${martyr.name} | یادمان ۱۴ شهید حسن‌آباد خالصه`,
      description,
      images: martyr.image ? [{ url: martyr.image, alt: martyr.name }] : undefined,
    },
  };
}

export default async function MartyrDetailPage({ params }: Props) {
  const { id } = await params;
  const index = MARTYRS.findIndex((m) => m.id === Number(id));

  if (index === -1) {
    notFound();
  }

  const martyr = MARTYRS[index];
  const prevMartyr = index > 0 ? MARTYRS[index - 1] : null;
  const nextMartyr = index < MARTYRS.length - 1 ? MARTYRS[index + 1] : null;

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: martyr.name,
    jobTitle: martyr.title ?? "شهید",
    birthDate: martyr.birthYear,
    deathDate: martyr.martyrdomDate,
    deathPlace: {
      "@type": "Place",
      name: martyr.martyrdomPlace,
    },
    description: martyr.biography,
    image: `${SITE_URL}${martyr.image}`,
    url: `${SITE_URL}/shohada/${martyr.id}`,
  };

  return (
    <main
      dir="rtl"
      className="min-h-screen bg-[#06131E] px-4 py-10 text-slate-100 sm:px-6"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
      />

      <div className="mx-auto max-w-3xl">
        <nav
          aria-label="مسیر صفحه"
          className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm backdrop-blur-md"
        >
          <div className="flex items-center gap-2 text-slate-300">
            <Link href="/" className="transition hover:text-amber-300">
              صفحه اصلی ختم قرآن
            </Link>
            <span>/</span>
            <Link href="/shohada" className="transition hover:text-amber-300">
              یادمان شهدا
            </Link>
            <span>/</span>
            <span className="font-semibold text-amber-300">{martyr.name}</span>
          </div>

          <Link
            href={`/shohada?martyr=${martyr.id}`}
            className="rounded-xl bg-amber-500/20 px-3 py-1.5 text-xs font-medium text-amber-200 transition hover:bg-amber-500/30"
          >
            مشاهده در نمای یادمان و گالری
          </Link>
        </nav>

        <article className="overflow-hidden rounded-3xl border border-amber-400/20 bg-[#0B1D2E]/90 p-6 shadow-2xl sm:p-8">
          <header className="flex flex-col items-center gap-6 border-b border-white/10 pb-8 sm:flex-row sm:items-start">
            <MartyrOnlineImg src={martyr.image} alt={martyr.name} className="h-44 w-36 shrink-0 rounded-2xl border border-amber-400/30 object-cover shadow-lg" />

            <div className="flex-1 text-center sm:text-right">
              {martyr.title && (
                <span className="mb-2 inline-block rounded-full border border-amber-400/30 bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-300">
                  {martyr.title}
                </span>
              )}
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                {martyr.name}
              </h1>

              <dl className="mt-4 grid grid-cols-1 gap-2.5 text-sm text-slate-300 sm:grid-cols-2">
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <dt className="text-xs text-slate-400">تاریخ تولد</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">
                    {martyr.birthYear}
                  </dd>
                </div>
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <dt className="text-xs text-slate-400">تاریخ شهادت</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">
                    {martyr.martyrdomDate}
                  </dd>
                </div>
                <div className="rounded-xl bg-white/5 px-3 py-2">
                  <dt className="text-xs text-slate-400">محل شهادت</dt>
                  <dd className="mt-0.5 font-medium text-slate-100">
                    {martyr.martyrdomPlace}
                  </dd>
                </div>
                {martyr.operation && (
                  <div className="rounded-xl bg-white/5 px-3 py-2">
                    <dt className="text-xs text-slate-400">عملیات</dt>
                    <dd className="mt-0.5 font-medium text-slate-100">
                      {martyr.operation}
                    </dd>
                  </div>
                )}
              </dl>
            </div>
          </header>

          <section className="mt-8">
            <h2 className="mb-3 text-lg font-bold text-amber-300">
              زندگینامه {martyr.name}
            </h2>
            <div className="space-y-4 text-justify leading-8 text-slate-200">
              {martyr.biography.split("\n\n").map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </section>

          {martyr.will && (
            <section className="mt-8 rounded-2xl border border-amber-400/20 bg-amber-500/5 p-5 sm:p-6">
              <h2 className="mb-3 text-lg font-bold text-amber-300">
                فرازی از وصیت‌نامه {martyr.name}
              </h2>
              <blockquote className="space-y-4 text-justify leading-8 text-slate-200">
                {martyr.will.split("\n\n").map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </blockquote>
            </section>
          )}

          <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border border-amber-400/20 bg-amber-400/10 p-5 sm:flex-row">
            <p className="text-center text-sm text-slate-200 sm:text-right">
              هدیه به روح مطهر <strong>{martyr.name}</strong> و ۱۴ شهید
              حسن‌آباد خالصه، در ختم آیه‌ای قرآن کریم مشارکت کنید.
            </p>
            <Link
              href="/"
              className="shrink-0 rounded-xl bg-gradient-to-l from-amber-500 to-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90"
            >
              قرائت یک آیه قرآن
            </Link>
          </div>
        </article>

        <div className="mt-6 flex items-center justify-between gap-4 text-sm">
          {prevMartyr ? (
            <Link
              href={`/shohada/${prevMartyr.id}`}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-slate-200 transition hover:border-amber-400/40 hover:text-amber-300"
            >
              → {prevMartyr.name}
            </Link>
          ) : (
            <span />
          )}

          {nextMartyr ? (
            <Link
              href={`/shohada/${nextMartyr.id}`}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-slate-200 transition hover:border-amber-400/40 hover:text-amber-300"
            >
              {nextMartyr.name} ←
            </Link>
          ) : (
            <span />
          )}
        </div>
      </div>
    </main>
  );
}
