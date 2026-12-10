import type { Metadata } from "next";
import type { ReactNode } from "react";

type RouteProps = {
  params: Promise<{ id: string }>;
};

type LayoutProps = RouteProps & {
  children: ReactNode;
};

type ListingSeo = {
  title: string;
  category: string;
  country: string | null;
  region: string | null;
  location_name: string | null;
  cover: string | null;
  parent_listing_id: string | null;
};

function isListingSeo(value: unknown): value is ListingSeo {
  return (
    typeof value === "object" &&
    value !== null &&
    "title" in value &&
    typeof value.title === "string" &&
    "category" in value &&
    typeof value.category === "string" &&
    "country" in value &&
    (typeof value.country === "string" || value.country === null) &&
    "region" in value &&
    (typeof value.region === "string" || value.region === null) &&
    "location_name" in value &&
    (typeof value.location_name === "string" || value.location_name === null) &&
    "cover" in value &&
    (typeof value.cover === "string" || value.cover === null) &&
    "parent_listing_id" in value &&
    (typeof value.parent_listing_id === "string" ||
      value.parent_listing_id === null)
  );
}

export async function generateMetadata({
  params,
}: RouteProps): Promise<Metadata> {
  const { id } = await params;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) {
    return {
      title: "Explore a RealTravo place",
      description: "Discover places and experiences across East Africa.",
    };
  }

  const endpoint = new URL("/rest/v1/listing_cards", supabaseUrl);
  endpoint.searchParams.set("id", `eq.${id}`);
  endpoint.searchParams.set(
    "select",
    "title,category,country,region,location_name,cover,parent_listing_id",
  );
  let rows: unknown;
  try {
    const response = await fetch(endpoint, {
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
      },
      next: { revalidate: 3600 },
    });
    if (!response.ok) {
      console.error(`Could not load listing metadata (${response.status}).`);
      return {
        title: "Explore a RealTravo place",
        description: "Discover places and experiences across East Africa.",
        robots: { index: false, follow: true },
      };
    }
    rows = await response.json();
  } catch (metadataError) {
    console.error("Could not load listing metadata.", metadataError);
    return {
      title: "Explore a RealTravo place",
      description: "Discover places and experiences across East Africa.",
      robots: { index: false, follow: true },
    };
  }
  const listing = Array.isArray(rows) ? rows.find(isListingSeo) : undefined;
  if (!listing) {
    return {
      title: "Explore a RealTravo place",
      description: "Discover places and experiences across East Africa.",
      robots: { index: false, follow: true },
    };
  }
  if (listing.category === "attraction") {
    return {
      title: listing.title,
      robots: { index: false, follow: true },
    };
  }
  if (listing.category === "event") {
    return {
      title: listing.title,
      alternates: listing.parent_listing_id
        ? {
            canonical: `/listing/${encodeURIComponent(listing.parent_listing_id)}#event-${encodeURIComponent(id)}`,
          }
        : undefined,
      robots: { index: false, follow: true },
    };
  }

  const location = [
    listing.location_name,
    listing.region,
    listing.country,
  ]
    .filter(Boolean)
    .join(", ");
  const description = `Explore ${listing.title}${location ? ` in ${location}` : ""} on RealTravo.`;
  const image = listing.cover?.startsWith("https://")
    ? listing.cover
    : undefined;
  return {
    title: listing.title,
    description,
    keywords: [listing.category, location, "RealTravo"].filter(Boolean),
    alternates: { canonical: `/listing/${encodeURIComponent(id)}` },
    openGraph: {
      title: listing.title,
      description,
      type: "website",
      ...(image ? { images: [image] } : {}),
    },
  };
}

export default function ListingLayout({ children }: LayoutProps) {
  return children;
}
