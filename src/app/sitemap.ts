import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { getAppUrl } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const staticPages = [
    "",
    "/constituencies",
    "/how-it-works",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/methodology",
    "/disclaimer",
  ];

  const [constituencies, candidates] = await Promise.all([
    prisma.constituency.findMany({
      where: { isActive: true },
      select: { slug: true, updatedAt: true },
    }),
    prisma.candidate.findMany({
      where: { isPublished: true, isArchived: false },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  return [
    ...staticPages.map((path) => ({
      url: `${baseUrl}${path}`,
      lastModified: new Date(),
      changeFrequency: "daily" as const,
      priority: path === "" ? 1 : 0.8,
    })),
    ...constituencies.map((c) => ({
      url: `${baseUrl}/constituency/${c.slug}`,
      lastModified: c.updatedAt,
      changeFrequency: "hourly" as const,
      priority: 0.9,
    })),
    ...candidates.map((cand) => ({
      url: `${baseUrl}/candidate/${cand.slug}`,
      lastModified: cand.updatedAt,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
  ];
}
