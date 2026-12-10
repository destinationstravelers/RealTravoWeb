import type { MetadataRoute } from "next";
import { categories } from "../lib/categories";

export default function sitemap(): MetadataRoute.Sitemap {
  const configuredOrigin =
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "");
  if (!configuredOrigin) return [];

  const origin = configuredOrigin.endsWith("/")
    ? configuredOrigin.slice(0, -1)
    : configuredOrigin;
  const paths = [
    "/",
    "/explore",
    "/sign-in",
    "/become-a-host",
    ...categories.map(
      (category) =>
        `/explore?category=${encodeURIComponent(category.key)}`,
    ),
  ];
  return paths.map((path) => ({
    url: `${origin}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : path.startsWith("/explore") ? 0.8 : 0.5,
  }));
}
