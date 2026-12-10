import type { MetadataRoute } from "next";
import { getApprovedProfiles } from "@/lib/data/directory";

export const revalidate = 300;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
    "http://localhost:3000";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/join`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/request`,
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  const profiles = await getApprovedProfiles();
  const memberRoutes: MetadataRoute.Sitemap = profiles.map((profile) => ({
    url: `${siteUrl}/member/${profile.slug}`,
    lastModified: profile.created_at ? new Date(profile.created_at) : undefined,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...memberRoutes];
}
