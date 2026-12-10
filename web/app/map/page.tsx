import type { Metadata } from "next";
import ExploreContent from "../../components/ExploreContent";

export const metadata: Metadata = {
  title: "Map places in East Africa",
  description: "See RealTravo places and experiences on a map.",
  alternates: { canonical: "/map" },
};

type Props = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    country?: string;
    region?: string;
    page?: string;
  }>;
};

export default async function MapPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <ExploreContent
      initialCategory={params.category ?? ""}
      initialCountry={params.country ?? ""}
      initialPage={Math.max(1, Number(params.page) || 1)}
      initialQuery={params.q ?? ""}
      initialRegion={params.region ?? ""}
      initialView="map"
    />
  );
}
