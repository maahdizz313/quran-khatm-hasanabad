import type { MetadataRoute } from "next";
import { MARTYRS } from "@/lib/martyrs";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://khatmshahidan.apps.teh11.abrhapaas.com";
  const now = new Date();

  const martyrRoutes: MetadataRoute.Sitemap = MARTYRS.map((martyr) => ({
    url: `${baseUrl}/shohada/${martyr.id}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/shohada`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...martyrRoutes,
  ];
}
