"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryName, categoryPhotos, imageUrl, money } from "../../../lib/categories";
import { getSupabase } from "../../../lib/supabase";
import type { ListingData, ListingPrice } from "../../../lib/types";

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const [listing, setListing] = useState<ListingData | null>(null);
  const [prices, setPrices] = useState<ListingPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      const supabase = getSupabase();
      const [listingResult, priceResult] = await Promise.all([
        supabase
          .from("listings")
          .select("*, providers(business_name)")
          .eq("id", id)
          .single(),
        supabase
          .from("listing_prices")
          .select("*")
          .eq("listing_id", id)
          .eq("is_available", true)
          .order("price"),
      ]);
      if (!active) return;
      if (listingResult.error) {
        setError(listingResult.error.message);
      } else {
        const data = listingResult.data as ListingData;
        const photos = data.photos ?? [];
        setListing({ ...data, cover: photos[0] ?? null });
        if (priceResult.error) setError(priceResult.error.message);
        else setPrices((priceResult.data ?? []) as ListingPrice[]);
      }
      setLoading(false);
    };
    load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="page-width content-section">
        <div className="empty-state" aria-live="polite">
          Loading place details…
        </div>
      </div>
    );
  }
  if (error || !listing) {
    return (
      <div className="page-width content-section">
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load this place. {error || "It may no longer be available."}
        </div>
        <p style={{ marginTop: 18 }}>
          <Link className="text-link" href="/explore">
            Back to explore
          </Link>
        </p>
      </div>
    );
  }

  const photos =
    listing.photos?.map(imageUrl).filter((photo): photo is string => !!photo) ??
    [];
  const heroPhoto =
    photos[0] ?? categoryPhotos[listing.category] ?? categoryPhotos.hotel;
  const otherPhotos = photos.slice(1, 3);
  const location = [
    listing.location_name,
    listing.region,
    listing.country,
  ]
    .filter(Boolean)
    .join(", ");
  const lowestPrice = prices.length
    ? Math.min(...prices.map((price) => Number(price.price)))
    : listing.from_price;
  const bookingHref = `/booking?listing=${encodeURIComponent(listing.id)}`;

  return (
    <div className="page-width content-section detail-hero">
      <div className="detail-gallery">
        <img src={heroPhoto} alt={listing.title} />
        {otherPhotos.length > 0 && (
          <div className="detail-side-photos">
            {otherPhotos.map((photo) => (
              <img src={photo} alt={`${listing.title} view`} key={photo} />
            ))}
          </div>
        )}
      </div>
      <div className="detail-summary">
        <div>
          <span className="eyebrow">{categoryName(listing.category)}</span>
          <h1>{listing.title}</h1>
          <div className="detail-location">
            {location || "East Africa"}
            {Number(listing.rating_count) > 0 &&
              ` · ★ ${Number(listing.rating_avg).toFixed(1)} (${listing.rating_count} reviews)`}
          </div>
        </div>
        <div className="detail-price">
          <strong>{money(lowestPrice)}</strong>
          <Link className="button" href={bookingHref}>
            Request to book
          </Link>
        </div>
      </div>
      <div className="detail-columns">
        <div className="detail-main">
          <section className="panel">
            <h2>About this place</h2>
            <p>{listing.description || "A lovely place to add to your next trip."}</p>
            {listing.providers?.business_name && (
              <p style={{ marginTop: 14 }}>
                Hosted by <strong>{listing.providers.business_name}</strong>
              </p>
            )}
          </section>
          {prices.length > 0 && (
            <section className="panel">
              <h2>Available options</h2>
              <div className="price-list">
                {prices.map((price) => (
                  <div className="price-option" key={price.id}>
                    <div>
                      <strong>{price.label}</strong>
                      <small>
                        {price.kind.replaceAll("_", " ")} ·{" "}
                        {price.unit.replaceAll("_", " ")}
                        {price.max_guests
                          ? ` · up to ${price.max_guests} guests`
                          : ""}
                      </small>
                    </div>
                    <strong>{money(price.price)}</strong>
                  </div>
                ))}
              </div>
            </section>
          )}
          {!!listing.facilities?.length && (
            <section className="panel">
              <h2>What this place offers</h2>
              <p>{listing.facilities.join(" · ")}</p>
            </section>
          )}
          {(listing.meeting_point || listing.pickup_from_guest_location) && (
            <section className="panel">
              <h2>Meeting and pickup</h2>
              {listing.meeting_point && <p>Meet at {listing.meeting_point}.</p>}
              {listing.pickup_from_guest_location && (
                <p style={{ marginTop: 8 }}>
                  Host-arranged pickup is available
                  {Number(listing.pickup_fee) > 0
                    ? ` for ${money(listing.pickup_fee)}.`
                    : "."}
                </p>
              )}
            </section>
          )}
        </div>
        <aside className="booking-card">
          <h2>Make it your trip</h2>
          <p>
            Send a booking request for this place. You can review your trip
            details before you submit it.
          </p>
          <Link className="button" href={bookingHref}>
            Request to book <span aria-hidden="true">→</span>
          </Link>
          <p style={{ marginTop: 14, marginBottom: 0 }}>
            {categoryName(listing.category)} · {location || "East Africa"}
          </p>
        </aside>
      </div>
    </div>
  );
}
