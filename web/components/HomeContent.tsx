"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  categories,
  categoryPhotos,
  imageUrl,
  type BrowsableCategory,
} from "../lib/categories";
import { getSupabase } from "../lib/supabase";
import type { ListingCardData } from "../lib/types";
import Icon, { type IconName } from "./Icon";
import ListingCard from "./ListingCard";
import SearchSuggestionsInput from "./SearchSuggestionsInput";

const categoryIcons: Record<BrowsableCategory, IconName> = {
  hotel: "hotel",
  resort: "resort",
  campsite: "camp",
  guide: "guide",
};

export default function HomeContent() {
  const router = useRouter();
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [nearbyListings, setNearbyListings] = useState<ListingCardData[] | null>(
    null,
  );
  const [nearbyLoading, setNearbyLoading] = useState(false);
  const [nearbyError, setNearbyError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data, error: queryError } = await getSupabase()
        .from("listing_cards")
        .select("*")
        .neq("category", "attraction")
        .neq("category", "event")
        .order("is_prioritized", { ascending: false })
        .order("rating_avg", { ascending: false })
        .limit(18);
        if (!active) return;
        if (queryError) {
          setError(queryError.message);
          return;
        }
        setListings((data ?? []) as ListingCardData[]);
    };
    load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
    });
    return () => {
      active = false;
    };
  }, []);

  const imageFor = (category: BrowsableCategory) =>
    imageUrl(listings.find((listing) => listing.category === category)?.cover) ||
    categoryPhotos[category];

  const findNearby = () => {
    setNearbyError("");
    setNearbyListings(null);
    if (!navigator.geolocation) {
      setNearbyError("Location is not available in this browser.");
      return;
    }
    setNearbyLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const { data, error: nearbyQueryError } = await getSupabase().rpc(
            "top_rated_near",
            {
              p_lat: coords.latitude,
              p_lng: coords.longitude,
              p_radius_km: 300,
              lim: 30,
            },
          );
          if (nearbyQueryError) throw new Error(nearbyQueryError.message);
          setNearbyListings(
            ((data ?? []) as ListingCardData[]).filter(
              (listing) =>
                listing.category !== "attraction" &&
                listing.category !== "event",
            ),
          );
        } catch (nearbyQueryError) {
          setNearbyError(
            nearbyQueryError instanceof Error
              ? nearbyQueryError.message
              : "Nearby places could not be loaded.",
          );
        } finally {
          setNearbyLoading(false);
        }
      },
      (locationError) => {
        setNearbyError(
          locationError.code === locationError.PERMISSION_DENIED
            ? "Allow location access to find places near you."
            : "Your location could not be found. Try again.",
        );
        setNearbyLoading(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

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

      <section className="section section-white" id="nearby">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">A little closer to you</span>
              <h2>Places near you</h2>
              <p>Find top-rated stays and experiences around your location.</p>
            </div>
            <button
              className="button button-secondary nearby-button"
              disabled={nearbyLoading}
              onClick={findNearby}
              type="button"
            >
              {nearbyLoading ? "Finding places…" : "Use my location"}
            </button>
          </div>
          {nearbyError && (
            <div className="message-card message-error" role="alert">
              {nearbyError}
            </div>
          )}
          {nearbyListings?.length ? (
            <div className="listing-rail">
              {nearbyListings.map((listing) => (
                <ListingCard item={listing} key={listing.id} />
              ))}
            </div>
          ) : nearbyListings && !nearbyError ? (
            <div className="empty-state">No nearby places found yet.</div>
          ) : !nearbyError ? (
            <p className="nearby-prompt">
              Choose “Use my location” to see nearby recommendations.
            </p>
          ) : null}
        </div>
      </section>

      <section className="section" id="featured">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Worth the journey</span>
              <h2>All places</h2>
              <p>Browse stays, campsites, and tours in one place.</p>
            </div>
            <Link className="text-link" href="/explore">
              See all places <span aria-hidden="true">→</span>
            </Link>
          </div>
          {error ? (
            <div className="message-card message-error" role="alert">
              We couldn&apos;t load places right now. {error}
            </div>
          ) : listings.length ? (
            <div className="listing-rail">
              {listings.map((listing) => (
                <ListingCard item={listing} key={listing.id} />
              ))}
            </div>
          ) : (
            <div className="empty-state" aria-live="polite">
              Loading places to explore…
            </div>
          )}
        </div>
      </section>
    </>
  );
}
