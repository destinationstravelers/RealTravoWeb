"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ImageSlideshow from "./ImageSlideshow";
import Icon from "./Icon";
import { categoryName, categoryPhotos, imageUrl, money } from "../lib/categories";
import { getSupabase } from "../lib/supabase";
import type { ListingPrice } from "../lib/types";

type ParentListing = {
  id: string;
  title: string;
  category: string;
  photos: string[] | null;
  providers?: { business_name: string | null } | { business_name: string | null }[] | null;
};

export default function ListingPriceDetail({
  listingId,
  priceId,
  kind,
}: {
  listingId: string;
  priceId: string;
  kind: "activity" | "facility";
}) {
  const [listing, setListing] = useState<ParentListing | null>(null);
  const [item, setItem] = useState<ListingPrice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const [listingResult, itemResult] = await Promise.all([
        supabase
          .from("listings")
          .select("id,title,category,photos,providers(business_name)")
          .eq("id", listingId)
          .single(),
        supabase
          .from("listing_prices")
          .select("*")
          .eq("id", priceId)
          .eq("listing_id", listingId)
          .eq("kind", kind)
          .eq("is_available", true)
          .single(),
      ]);
      if (!active) return;
      if (listingResult.error) throw listingResult.error;
      if (itemResult.error) throw itemResult.error;
      setListing(listingResult.data as ParentListing);
      setItem(itemResult.data as ListingPrice);
      setLoading(false);
    };

    void load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error
          ? loadError.message
          : `This ${kind} is not available.`,
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [kind, listingId, priceId]);

  if (loading) {
    return (
      <div className="page-width content-section">
        <div aria-live="polite" className="empty-state">Loading {kind} details…</div>
      </div>
    );
  }
  if (error || !listing || !item) {
    return (
      <div className="page-width content-section">
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load this {kind}. {error || "It may no longer be available."}
        </div>
        <Link className="text-link" href={`/listing/${encodeURIComponent(listingId)}`}>
          Back to place
        </Link>
      </div>
    );
  }

  const priceImages = (item.photo_urls ?? [])
    .map(imageUrl)
    .filter((photo): photo is string => !!photo);
  const singlePhoto = imageUrl(item.photo_url);
  const images = [
    ...priceImages,
    ...(singlePhoto ? [singlePhoto] : []),
  ];
  const fallbackPhoto =
    kind === "activity"
      ? categoryPhotos.activity
      : imageUrl(listing.photos?.[0]) ?? categoryPhotos.hotel;
  const photoList = images.length ? images : [fallbackPhoto];
  const bookingHref = `/booking?listing=${encodeURIComponent(listing.id)}&price=${encodeURIComponent(item.id)}`;
  const provider = Array.isArray(listing.providers)
    ? listing.providers[0]
    : listing.providers;

  return (
    <div className="page-width content-section price-detail-page">
      <Link className="back-link" href={`/listing/${encodeURIComponent(listing.id)}`}>
        <Icon name="chevron-left" /> Back to {listing.title}
      </Link>
      <ImageSlideshow images={photoList} title={item.label} />
      <div className="price-detail-summary">
        <div>
          <span className="eyebrow">{kind === "activity" ? "Activity at this place" : "Facility at this place"}</span>
          <h1>{item.label}</h1>
          <p>
            Available at{" "}
            <Link className="text-link" href={`/listing/${encodeURIComponent(listing.id)}`}>
              {listing.title}
            </Link>
            {" · "}{categoryName(listing.category)}
          </p>
          {provider?.business_name && (
            <p>Hosted by {provider.business_name}</p>
          )}
        </div>
        <div className="price-detail-booking">
          <strong>{money(item.price)} <small>/ {item.unit.replaceAll("_", " ")}</small></strong>
          <Link className="button" href={bookingHref}>
            {kind === "activity" ? "Book activity" : "Request facility booking"}
          </Link>
        </div>
      </div>
      <section className="panel price-detail-description">
        <h2>About this {kind}</h2>
        <p>{item.description || `${item.label} is available at ${listing.title}. Contact the host for details.`}</p>
      </section>
      <div className="mobile-booking-bar price-detail-mobile-booking">
        <div><small>From</small><strong>{money(item.price)}</strong></div>
        <Link className="button" href={bookingHref}>
          {kind === "activity" ? "Book now" : "Request"}
        </Link>
      </div>
    </div>
  );
}
