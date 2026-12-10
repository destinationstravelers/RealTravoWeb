"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { categories } from "../lib/categories";
import { getSupabase } from "../lib/supabase";
import type { ListingCardData } from "../lib/types";
import ListingCard from "./ListingCard";
import SearchSuggestionsInput from "./SearchSuggestionsInput";

type Props = {
  initialQuery: string;
  initialCategory: string;
};

export default function ExploreContent({
  initialQuery,
  initialCategory,
}: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    categories.some((item) => item.key === initialCategory) ? initialCategory : "",
  );
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      let request = getSupabase()
        .from("listing_cards")
        .select("*")
        .neq("category", "attraction")
        .neq("category", "event")
        .order("is_prioritized", { ascending: false })
        .order("rating_avg", { ascending: false })
        .limit(60);
      if (category) request = request.eq("category", category);
      const term = query.trim().replace(/[,()%]/g, " ");
      if (term) {
        request = request.or(
          `title.ilike.%${term}%,region.ilike.%${term}%,country.ilike.%${term}%,location_name.ilike.%${term}%`,
        );
      }
      const { data, error: queryError } = await request;
      if (!active) return;
      if (queryError) setError(queryError.message);
      else setListings((data ?? []) as ListingCardData[]);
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
  }, [category, query]);

  const setCategoryFilter = (value: string) => {
    setCategory(value);
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (value) params.set("category", value);
    window.history.replaceState(
      null,
      "",
      `/explore${params.size ? `?${params.toString()}` : ""}`,
    );
  };

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Make it a trip to remember</span>
        <h1>Explore places & experiences</h1>
        <p>Find a stay, a local adventure or something new to try.</p>
      </div>
      <form
        className="search-panel"
        action="/explore"
        style={{ marginBottom: 23, border: "1px solid var(--line)" }}
      >
        <div className="search-field">
          <label htmlFor="explore-search">Search destinations and places</label>
          <SearchSuggestionsInput
            id="explore-search"
            value={query}
            onChange={setQuery}
            category={category || undefined}
            onSelectTerm={(term) => {
              const params = new URLSearchParams();
              params.set("q", term);
              if (category) params.set("category", category);
              window.history.replaceState(null, "", `/explore?${params.toString()}`);
            }}
            placeholder="Try a city, country or activity"
          />
        </div>
        <div className="search-divider" />
        <div className="search-field">
          <label htmlFor="explore-category">Category</label>
          <select
            id="explore-category"
            name="category"
            value={category}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option value={item.key} key={item.key}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <button className="button" type="submit">
          Search
        </button>
      </form>
      <div className="filter-bar" aria-label="Filter by category">
        <button
          className={`filter-chip${category ? "" : " active"}`}
          onClick={() => setCategoryFilter("")}
          type="button"
        >
          All places
        </button>
        {categories.map((item) => (
          <button
            className={`filter-chip${category === item.key ? " active" : ""}`}
            onClick={() => setCategoryFilter(item.key)}
            type="button"
            key={item.key}
          >
            {item.label}
          </button>
        ))}
      </div>
      {loading ? (
        <div className="empty-state" aria-live="polite">
          Finding places for you…
        </div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load these places. {error}
        </div>
      ) : listings.length ? (
        <div className="listing-grid">
          {listings.map((listing) => (
            <ListingCard item={listing} key={listing.id} />
          ))}
        </div>
      ) : (
        <div className="empty-state">
          No places match this search yet. Try another destination or{" "}
          <Link className="text-link" href="/explore">
            clear your filters
          </Link>
          .
        </div>
      )}
    </div>
  );
}
