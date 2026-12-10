import type { Metadata } from "next";
import ExploreContent from "../../components/ExploreContent";
import { categories } from "../../lib/categories";

type Props = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    country?: string;
    region?: string;
    page?: string;
  }>;
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  const category = categories.find((item) => item.key === params.category);
  const title = category
    ? `Explore ${category.label.toLowerCase()} in East Africa`
    : "Explore places and experiences in East Africa";
  const description = category
    ? `Browse ${category.label.toLowerCase()} and plan your next East Africa trip with RealTravo.`
    : "Search hotels, resorts, campsites, local experiences, and guided tours across East Africa.";
  const canonical = category
    ? `/explore?category=${encodeURIComponent(category.key)}`
    : "/explore";

  return {
    title,
    description,
    keywords: category
      ? [category.label, `${category.label} East Africa`, "RealTravo"]
      : ["East Africa travel", "hotels", "resorts", "campsites", "guided tours"],
    alternates: { canonical },
    robots: { index: !params.q, follow: true },
    openGraph: { title, description, type: "website" },
  };
}

export default async function ExplorePage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <ExploreContent
      initialQuery={params.q ?? ""}
      initialCategory={params.category ?? ""}
      initialCountry={params.country ?? ""}
      initialRegion={params.region ?? ""}
      initialPage={Math.max(1, Number(params.page) || 1)}
    />
  );
}
