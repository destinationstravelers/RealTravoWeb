"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryName, categoryPhotos, imageUrl, money } from "../../../lib/categories";
import { getSupabase } from "../../../lib/supabase";
import type { ListingData, ListingPrice, VenueEventData } from "../../../lib/types";
import ShareEventButton from "../../../components/ShareEventButton";
import SaveListingButton from "../../../components/SaveListingButton";
import ShareListingButton from "../../../components/ShareListingButton";
import ImageSlideshow from "../../../components/ImageSlideshow";

type ReviewData = {
  rating: number;
  comment: string | null;
  created_at: string;
};

export default function ListingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [listing, setListing] = useState<ListingData | null>(null);
  const [prices, setPrices] = useState<ListingPrice[]>([]);
  const [events, setEvents] = useState<VenueEventData[]>([]);
  const [reviews, setReviews] = useState<ReviewData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [eventsError, setEventsError] = useState("");
  const [reviewsError, setReviewsError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      const supabase = getSupabase();
      const [listingResult, priceResult, reviewResult] = await Promise.all([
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
        supabase
          .from("reviews")
          .select("rating,comment,created_at")
          .eq("listing_id", id)
          .order("created_at", { ascending: false })
          .limit(10),
      ]);
      if (!active) return;
      if (listingResult.error) {
        setError(listingResult.error.message);
      } else {
        const data = listingResult.data as ListingData;
        if (data.category === "attraction") {
          setError("This listing is no longer available.");
          setLoading(false);
          return;
        }
        if (data.category === "event") {
          if (data.parent_listing_id) {
            const { data: venue } = await supabase
              .from("listing_cards")
              .select("id,category")
              .eq("id", data.parent_listing_id)
              .maybeSingle();
            if (
              venue &&
              ["hotel", "resort", "campsite"].includes(venue.category)
            ) {
              router.replace(`/listing/${venue.id}#event-${data.id}`);
              return;
            }
          }
          setError("Events are available from their hotel, resort, or campsite page.");
          setLoading(false);
          return;
        }
        const photos = data.photos ?? [];
        setListing({ ...data, cover: photos[0] ?? null });
        if (priceResult.error) setError(priceResult.error.message);
        else setPrices((priceResult.data ?? []) as ListingPrice[]);
        if (reviewResult.error) setReviewsError(reviewResult.error.message);
        else setReviews((reviewResult.data ?? []) as ReviewData[]);
        if (["hotel", "resort", "campsite"].includes(data.category)) {
          const { data: eventData, error: eventQueryError } = await supabase
            .from("listing_cards")
            .select(
              "id,category,title,event_date,cover,from_price,country,region,location_name",
            )
            .eq("parent_listing_id", id)
            .eq("category", "event")
            .order("event_date", { ascending: true });
          if (eventQueryError) setEventsError(eventQueryError.message);
          else setEvents((eventData ?? []) as VenueEventData[]);
        }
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
  }, [id, router]);

  useEffect(() => {
    if (!events.length || !window.location.hash) return;
    document
      .getElementById(decodeURIComponent(window.location.hash.slice(1)))
      ?.scrollIntoView();
  }, [events]);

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
        <p style={{ marginTop: 11 }}>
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
    photos[0] ??
    categoryPhotos[
      listing.category === "attraction" ? "hotel" : listing.category
    ] ??
    categoryPhotos.hotel;
  const location = [
    listing.location_name,
    listing.region,
    listing.country,
  ]
    .filter(Boolean)
    .join(", ");
  const roomAndBasePrices = prices.filter(
    (price) => !["activity", "facility"].includes(price.kind),
  );
  const pricesForStartingRate = roomAndBasePrices.length
    ? roomAndBasePrices
    : prices;
  const lowestPrice = pricesForStartingRate.length
    ? Math.min(...pricesForStartingRate.map((price) => Number(price.price)))
    : listing.from_price;
  const hasBookablePrice =
    lowestPrice != null && Number.isFinite(Number(lowestPrice));
  const bookingHref = `/booking?listing=${encodeURIComponent(listing.id)}`;
  const detailActivities = prices.filter(
    (price) => price.kind === "activity" && price.is_available !== false,
  );
  const detailFacilities = prices.filter(
    (price) => price.kind === "facility" && price.is_available !== false,
  );

  return (
    <div className="page-width content-section detail-hero">
      <ImageSlideshow
        images={photos.length ? photos : [heroPhoto]}
        title={listing.title}
      />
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
          <div className="detail-cta">
            <Link className="button" href={bookingHref}>
              Request to book
            </Link>
            <Link
              className="button button-secondary"
              href={`/inquiry?listing=${encodeURIComponent(listing.id)}`}
            >
              Message host
            </Link>
          </div>
          <div className="detail-actions">
            <SaveListingButton
              listingId={listing.id}
              listingTitle={listing.title}
              showLabel
            />
            <ShareListingButton
              listingId={listing.id}
              listingTitle={listing.title}
              showLabel
            />
          </div>
        </div>
      </div>
      <div className="detail-columns">
        <div className="detail-main">
          <section className="panel">
            <h2>About this place</h2>
            <p>{listing.description || "A lovely place to add to your next trip."}</p>
            {listing.providers?.business_name && (
              <p style={{ marginTop: 8 }}>
                Hosted by <strong>{listing.providers.business_name}</strong>
              </p>
            )}
          </section>
          {roomAndBasePrices.length > 0 && (
            <section className="panel">
              <h2>Available options</h2>
              <div className="price-list">
                {roomAndBasePrices.map((price) => (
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
          {detailActivities.length > 0 && (
            <section className="panel">
              <h2>Activities at this place</h2>
              <div className="detail-option-grid">
                {detailActivities.map((activity) => {
                  const activityPhoto =
                    imageUrl(activity.photo_urls?.[0]) ??
                    imageUrl(activity.photo_url) ??
                    categoryPhotos.activity;
                  return (
                    <article className="detail-option-card" key={activity.id}>
                      {activityPhoto && (
                        <img src={activityPhoto} alt="" loading="lazy" />
                      )}
                      <div className="detail-option-content">
                        <h3>{activity.label}</h3>
                        {activity.description && <p>{activity.description}</p>}
                        <strong>{money(activity.price)} / {activity.unit.replaceAll("_", " ")}</strong>
                        <div className="detail-option-actions">
                          <Link
                            className="text-link"
                            href={`/listing/${encodeURIComponent(listing.id)}/activity/${encodeURIComponent(activity.id)}`}
                          >
                            View details
                          </Link>
                          <Link
                            className="button button-secondary"
                            href={`/booking?listing=${encodeURIComponent(listing.id)}&price=${encodeURIComponent(activity.id)}`}
                          >
                            Request facility
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {detailFacilities.length > 0 && (
            <section className="panel">
              <h2>Facilities &amp; amenities</h2>
              <div className="detail-option-grid">
                {detailFacilities.map((facility) => {
                  const facilityPhoto =
                    imageUrl(facility.photo_urls?.[0]) ??
                    imageUrl(facility.photo_url) ??
                    imageUrl(listing.cover) ??
                    categoryPhotos.hotel;
                  return (
                    <article className="detail-option-card" key={facility.id}>
                      {facilityPhoto && (
                        <img src={facilityPhoto} alt="" loading="lazy" />
                      )}
                      <div className="detail-option-content">
                        <h3>{facility.label}</h3>
                        {facility.description && <p>{facility.description}</p>}
                        <strong>{money(facility.price)} / {facility.unit.replaceAll("_", " ")}</strong>
                        <div className="detail-option-actions">
                          <Link
                            className="text-link"
                            href={`/listing/${encodeURIComponent(listing.id)}/facility/${encodeURIComponent(facility.id)}`}
                          >
                            View details
                          </Link>
                          <Link
                            className="button button-secondary"
                            href={`/booking?listing=${encodeURIComponent(listing.id)}&price=${encodeURIComponent(facility.id)}`}
                          >
                            Book
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
          {!!listing.facilities?.length && (
            <section className="panel">
              <h2>What this place offers</h2>
              <ul className="facility-list">
                {listing.facilities.map((facility) => (
                  <li className="facility-chip" key={facility}>{facility}</li>
                ))}
              </ul>
            </section>
          )}
          {reviewsError && (
            <div className="message-card message-error" role="alert">
              We couldn&apos;t load guest reviews. {reviewsError}
            </div>
          )}
          <section className="panel">
            <h2>Guest reviews</h2>
            <p className="review-summary">
              {Number(listing.rating_count) > 0
                ? `★ ${Number(listing.rating_avg).toFixed(1)} from ${listing.rating_count} ${Number(listing.rating_count) === 1 ? "review" : "reviews"}`
                : "No guest reviews yet."}
            </p>
            {reviews.length > 0 && (
              <div className="review-list">
                {reviews.map((review, index) => (
                  <article className="review-card" key={`${review.created_at}-${index}`}>
                    <div className="review-heading">
                      <span aria-label={`${review.rating} out of 5 stars`}>
                        {"★".repeat(Math.max(0, Math.min(5, review.rating)))}
                      </span>
                      <time dateTime={review.created_at}>
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: "medium",
                        }).format(new Date(review.created_at))}
                      </time>
                    </div>
                    {review.comment && <p>{review.comment}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>
          {eventsError && (
            <div className="message-card message-error" role="alert">
              We couldn&apos;t load events for this place. {eventsError}
            </div>
          )}
          {events.length > 0 && (
            <section className="panel" id="events">
              <h2>Events at this place</h2>
              <div className="event-grid">
                {events.map((event) => (
                  <article className="event-card" id={`event-${event.id}`} key={event.id}>
                    <img
                      alt=""
                      src={imageUrl(event.cover) ?? categoryPhotos.event}
                    />
                    <div className="event-card-content">
                      <h3>{event.title}</h3>
                      <p>
                        {event.event_date
                          ? new Intl.DateTimeFormat(undefined, {
                              dateStyle: "medium",
                            }).format(new Date(event.event_date))
                          : "Date to be announced"}
                      </p>
                      <strong>{money(event.from_price)}</strong>
                      <div className="event-card-actions">
                        <Link
                          className="button"
                          href={`/booking?listing=${encodeURIComponent(event.id)}`}
                        >
                          Book event
                        </Link>
                        <ShareEventButton
                          eventTitle={event.title}
                          sharePath={`/listing/${encodeURIComponent(listing.id)}#event-${event.id}`}
                          venueTitle={listing.title}
                        />
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
          {(listing.meeting_point || listing.pickup_from_guest_location) && (
            <section className="panel">
              <h2>Meeting and pickup</h2>
              {listing.meeting_point && <p>Meet at {listing.meeting_point}.</p>}
              {listing.pickup_from_guest_location && (
                <p style={{ marginTop: 5 }}>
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
          <p style={{ marginTop: 8, marginBottom: 0 }}>
            {categoryName(listing.category)} · {location || "East Africa"}
          </p>
        </aside>
      </div>
      {hasBookablePrice && (
        <div className="mobile-booking-bar">
          <div>
            <small>From</small>
            <strong>{money(lowestPrice)}</strong>
          </div>
          <Link className="button" href={bookingHref}>Book now</Link>
        </div>
      )}
    </div>
  );
}
