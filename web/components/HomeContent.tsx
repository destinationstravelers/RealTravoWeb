"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  categories,
  categoryName,
  categoryPhotos,
  imageUrl,
  money,
  type BrowsableCategory,
} from "../lib/categories";
import { SELECTED_COUNTRY_STORAGE_KEY } from "../lib/location-preference";
import { getSupabase } from "../lib/supabase";
import type { ListingCardData } from "../lib/types";
import Icon, { type IconName } from "./Icon";
import ListingCard from "./ListingCard";
import SearchSuggestionsInput from "./SearchSuggestionsInput";

const categoryIcons: Record<BrowsableCategory, IconName> = {
  hotel: "bed",
  resort: "home",
  campsite: "campfire",
  guide: "guide",
};

type ActivityVenue = {
  id: string;
  title: string;
  category: string;
  country: string | null;
  region: string | null;
  location_name: string | null;
  photos: string[] | null;
};

type ActivityCardData = {
  id: string;
  listing_id: string;
  label: string;
  description: string | null;
  price: number;
  unit: string;
  photo_urls: string[] | null;
  listings: ActivityVenue | ActivityVenue[] | null;
};

const activitySelect =
  "id,listing_id,label,description,price,unit,photo_urls,listings!inner(id,title,category,country,region,location_name,photos)";

async function loadActivityCards(listingIds?: string[]) {
  if (listingIds && listingIds.length === 0) return [];
  let request = getSupabase()
    .from("listing_prices")
    .select(activitySelect)
    .eq("kind", "activity")
    .eq("is_available", true)
    .in("listings.category", ["hotel", "resort", "campsite"])
    .eq("listings.status", "approved")
    .is("listings.deleted_at", null);
  if (listingIds) request = request.in("listing_id", listingIds);
  const { data, error } = await request.order("label").limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []) as ActivityCardData[];
}

function getActivityVenue(activity: ActivityCardData) {
  return Array.isArray(activity.listings)
    ? activity.listings[0] ?? null
    : activity.listings;
}

function ActivityCard({ activity, venue }: {
  activity: ActivityCardData;
  venue: ActivityVenue;
}) {
  const location = [venue.location_name, venue.region, venue.country]
    .filter(Boolean)
    .join(", ");
  const photo =
    imageUrl(activity.photo_urls?.[0]) ??
    imageUrl(venue.photos?.[0]) ??
    categoryPhotos.activity;

  return (
    <article className="activity-card">
      <Link
        className="activity-card-link"
        href={`/listing/${encodeURIComponent(venue.id)}/activity/${encodeURIComponent(activity.id)}`}
      >
        <img alt="" loading="lazy" src={photo} />
        <div className="activity-card-content">
          <span className="activity-type">Activity</span>
          <span className="activity-venue">
            {categoryName(venue.category)} · {venue.title}
          </span>
          <h3>{activity.label}</h3>
          <p>{activity.description || `Available at ${venue.title}.`}</p>
          {location && <small>{location}</small>}
          <strong>{money(activity.price)} / {activity.unit.replaceAll("_", " ")}</strong>
        </div>
      </Link>
    </article>
  );
}

export default function HomeContent() {
  const router = useRouter();
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [featuredCountry, setFeaturedCountry] = useState("");
  const [activities, setActivities] = useState<ActivityCardData[]>([]);
  const [activitiesLoading, setActivitiesLoading] = useState(true);
  const [activitiesError, setActivitiesError] = useState("");
  const [nearbyActivities, setNearbyActivities] = useState<ActivityCardData[]>([]);
  const nearbyLookupStarted = useRef(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const preferredCountry =
        window.localStorage.getItem(SELECTED_COUNTRY_STORAGE_KEY) ?? "";
      setFeaturedCountry(preferredCountry);
      let request = getSupabase()
        .from("listing_cards")
        .select("*")
        .neq("category", "attraction")
        .neq("category", "event")
        .order("rating_count", { ascending: false })
        .order("rating_avg", { ascending: false });
      if (preferredCountry) request = request.eq("country", preferredCountry);
      const { data, error: queryError } = await request.limit(18);
      if (!active) return;
      if (queryError) {
        setError(queryError.message);
        setListingsLoading(false);
        return;
      }
      setListings((data ?? []) as ListingCardData[]);
      setListingsLoading(false);
    };
    load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
      setListingsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadActivityCards()
      .then((data) => {
        if (active) setActivities(data);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setActivitiesError(
            loadError instanceof Error
              ? loadError.message
              : "Activities could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setActivitiesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const imageFor = (category: BrowsableCategory) =>
    imageUrl(listings.find((listing) => listing.category === category)?.cover) ||
    categoryPhotos[category];

  useEffect(() => {
    if (!navigator.geolocation || nearbyLookupStarted.current) return;
    nearbyLookupStarted.current = true;
    let active = true;
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data, error: nearbyQueryError } = await getSupabase().rpc(
            "top_rated_near",
            {
              p_lat: coords.latitude,
              p_lng: coords.longitude,
              p_radius_km: 50,
              lim: 30,
            },
          );
          if (nearbyQueryError) throw new Error(nearbyQueryError.message);
          const venueIds = ((data ?? []) as ListingCardData[])
            .filter((listing) =>
              ["hotel", "resort", "campsite"].includes(listing.category),
            )
            .map((listing) => listing.id);
          const activityCards = await loadActivityCards(venueIds);
          const venueOrder = new Map(
            venueIds.map((listingId, index) => [listingId, index]),
          );
          activityCards.sort(
            (left, right) =>
              (venueOrder.get(left.listing_id) ?? Number.MAX_SAFE_INTEGER) -
              (venueOrder.get(right.listing_id) ?? Number.MAX_SAFE_INTEGER),
          );
          if (active) setNearbyActivities(activityCards);
        } catch (nearbyQueryError) {
          if (active) {
            console.error("Nearby activities could not be loaded.", nearbyQueryError);
          }
        }
      },
      () => undefined,
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
    return () => {
      active = false;
    };
  }, []);

  const renderActivityCards = (items: ActivityCardData[]) =>
    items.map((activity) => {
      const venue = getActivityVenue(activity);
      return venue ? (
        <ActivityCard
          activity={activity}
          key={activity.id}
          venue={venue}
        />
      ) : null;
    });

  return (
    <>
      <section className="hero">
        <div className="page-width hero-inner">
          <span className="eyebrow">Explore East Africa, your way</span>
          <h1>Find the places that make a trip unforgettable.</h1>
          <p className="hero-copy">
            From a quiet stay to a day full of adventure, discover trusted
            places and experiences in one place.
          </p>
          <form className="search-panel search-panel-pill" action="/explore">
            <div className="search-field">
              <label className="visually-hidden" htmlFor="home-search">
                Where would you like to go?
              </label>
              <SearchSuggestionsInput
                id="home-search"
                value={searchQuery}
                onChange={setSearchQuery}
                onSelectTerm={(term) => {
                  router.push(`/explore?${new URLSearchParams({ q: term })}`);
                }}
                placeholder="City, destination or experience"
              />
            </div>
            <button aria-label="Search places" className="button button-accent" type="submit">
              <Icon name="search" />
              <span>Search</span>
            </button>
          </form>
          <div className="trust-row" aria-label="RealTravo benefits">
            <span>Local experiences</span>
            <span>One easy place to plan</span>
            <span>Made for your next story</span>
          </div>
        </div>
      </section>

      <section className="section section-white" id="categories">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Start exploring</span>
              <h2>Find your kind of getaway</h2>
              <p>Browse stays, local adventures and memorable experiences.</p>
            </div>
            <Link className="text-link" href="/explore">
              Explore everything <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="category-grid">
            {categories.map((category) => (
              <Link
                className="category-card"
                data-category={category.key}
                href={`/explore?category=${category.key}`}
                key={category.key}
                style={{
                  backgroundImage: `linear-gradient(180deg, rgb(8 28 18 / 3%) 15%, rgb(8 28 18 / 60%) 100%), url("${imageFor(category.key)}")`,
                }}
              >
                <span aria-hidden="true" className="category-card-icon">
                  <Icon name={categoryIcons[category.key]} />
                </span>
                <span className="category-card-copy">
                  <span className="category-card-title">{category.label}</span>
                  <small>Discover places and experiences</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white" id="activities">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Things to do</span>
              <h2>All activities</h2>
              <p>Browse activities offered by hotels, resorts, and campsites.</p>
            </div>
          </div>
          {activitiesError ? (
            <div className="message-card message-error" role="alert">
              We couldn&apos;t load activities. {activitiesError}
            </div>
          ) : activitiesLoading ? (
            <div className="empty-state" aria-live="polite">
              Loading activities…
            </div>
          ) : activities.length ? (
            <div className="activity-grid">{renderActivityCards(activities)}</div>
          ) : (
            <div className="empty-state">No activities are available yet.</div>
          )}
        </div>
      </section>

      {nearbyActivities.length > 0 && (
        <section className="section section-white" id="nearby-activities">
          <div className="page-width">
            <div className="section-heading">
              <div>
                <span className="eyebrow">A little closer to you</span>
                <h2>Activities near you</h2>
                <p>Discover venue activities around your location.</p>
              </div>
            </div>
            <div className="activity-rail">
              {renderActivityCards(nearbyActivities)}
            </div>
          </div>
        </section>
      )}

      <section className="section" id="featured">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Worth the journey</span>
              <h2>
                {featuredCountry
                  ? `Top rated in ${featuredCountry}`
                  : "Top rated places"}
              </h2>
              <p>Popular places, ranked by review count and rating.</p>
            </div>
            <Link className="text-link" href="/explore">
              See all places <span aria-hidden="true">→</span>
            </Link>
          </div>
          {error ? (
            <div className="message-card message-error" role="alert">
              We couldn&apos;t load places right now. {error}
            </div>
          ) : listingsLoading ? (
            <div className="empty-state" aria-live="polite">
              Loading top-rated places…
            </div>
          ) : listings.length ? (
            <div className="listing-grid">
              {listings.map((listing) => (
                <ListingCard item={listing} key={listing.id} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              {featuredCountry
                ? `No reviewed places are available in ${featuredCountry} yet.`
                : "No places are available yet."}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
