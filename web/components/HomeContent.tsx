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
import ListingCard from "./ListingCard";
import SearchSuggestionsInput from "./SearchSuggestionsInput";

export default function HomeContent() {
  const router = useRouter();
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCategory, setSearchCategory] = useState("");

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
          <form className="search-panel" action="/explore">
            <div className="search-field">
              <label htmlFor="home-search">Where would you like to go?</label>
              <SearchSuggestionsInput
                id="home-search"
                value={searchQuery}
                onChange={setSearchQuery}
                category={searchCategory || undefined}
                onSelectTerm={(term) => {
                  const params = new URLSearchParams({ q: term });
                  if (searchCategory) params.set("category", searchCategory);
                  router.push(`/explore?${params.toString()}`);
                }}
                placeholder="City, destination or experience"
              />
            </div>
            <div className="search-divider" />
            <div className="search-field">
              <label htmlFor="home-category">What are you looking for?</label>
              <select
                id="home-category"
                name="category"
                onChange={(event) => setSearchCategory(event.target.value)}
                value={searchCategory}
              >
                <option value="">All experiences</option>
                {categories.map((category) => (
                  <option value={category.key} key={category.key}>
                    {category.label}
                  </option>
                ))}
              </select>
            </div>
            <button className="button button-accent" type="submit">
              Explore places <span aria-hidden="true">→</span>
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
                <span>
                  {category.label}
                  <small>Discover places and experiences</small>
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="featured">
        <div className="page-width">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Worth the journey</span>
              <h2>Places to put on your list</h2>
              <p>Get inspired by guest favourites and local discoveries.</p>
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
            <div className="listing-grid">
              {listings.slice(0, 6).map((listing) => (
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
