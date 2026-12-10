"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { categories } from "../lib/categories";
import { SELECTED_COUNTRY_STORAGE_KEY } from "../lib/location-preference";
import { getSupabase } from "../lib/supabase";
import type { ListingCardData } from "../lib/types";
import Icon from "./Icon";
import ListingCard from "./ListingCard";
import ExploreMap from "./ExploreMap";
import Pagination from "./Pagination";
import SearchSuggestionsInput from "./SearchSuggestionsInput";

const PAGE_SIZE = 12;

type Props = {
  initialQuery: string;
  initialCategory: string;
  initialCountry?: string;
  initialRegion?: string;
  initialPage?: number;
  initialView?: "list" | "map";
};

export default function ExploreContent({
  initialQuery,
  initialCategory,
  initialCountry = "",
  initialRegion = "",
  initialPage = 1,
  initialView = "list",
}: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(
    categories.some((item) => item.key === initialCategory) ? initialCategory : "",
  );
  const [country, setCountry] = useState(initialCountry);
  const [countryPreferenceLoaded, setCountryPreferenceLoaded] = useState(false);
  const [region, setRegion] = useState(initialRegion);
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [locationOptions, setLocationOptions] = useState<
    { country: string | null; region: string | null }[]
  >([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(Math.max(1, initialPage));
  const [view, setView] = useState<"list" | "map">(initialView);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterOptionsError, setFilterOptionsError] = useState("");

  const countries = Array.from(
    new Set(
      locationOptions
        .map((location) => location.country?.trim())
        .filter((value): value is string => !!value),
    ),
  ).sort((left, right) => left.localeCompare(right));
  const regions = Array.from(
    new Set(
      locationOptions
        .filter((location) => !country || location.country === country)
        .map((location) => location.region?.trim())
        .filter((value): value is string => !!value),
    ),
  ).sort((left, right) => left.localeCompare(right));

  useEffect(() => {
    if (initialCountry) {
      window.localStorage.setItem(SELECTED_COUNTRY_STORAGE_KEY, initialCountry);
    } else {
      const savedCountry = window.localStorage.getItem(SELECTED_COUNTRY_STORAGE_KEY);
      if (savedCountry) setCountry(savedCountry);
    }
    setCountryPreferenceLoaded(true);
  }, [initialCountry]);

  useEffect(() => {
    let active = true;
    const loadLocationOptions = async () => {
      const { data, error: optionsError } = await getSupabase()
        .from("listing_cards")
        .select("country,region")
        .neq("category", "attraction")
        .neq("category", "event")
        .limit(1000);
      if (!active) return;
      if (optionsError) {
        setFilterOptionsError(optionsError.message);
        return;
      }
      setLocationOptions(data ?? []);
    };
    void loadLocationOptions().catch((loadError: unknown) => {
      if (active) {
        setFilterOptionsError(
          loadError instanceof Error
            ? loadError.message
            : "Country and region filters could not be loaded.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!countryPreferenceLoaded) return;
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      let request = getSupabase()
        .from("listing_cards")
        .select("*", { count: "exact" })
        .neq("category", "attraction")
        .neq("category", "event")
        .order("rating_count", { ascending: false })
        .order("rating_avg", { ascending: false });
      if (category) request = request.eq("category", category);
      if (country) request = request.eq("country", country);
      if (region) request = request.eq("region", region);
      const term = query.trim().replace(/[,()%]/g, " ");
      if (term) {
        request = request.or(
          `title.ilike.%${term}%,region.ilike.%${term}%,country.ilike.%${term}%,location_name.ilike.%${term}%`,
        );
      }
      request = request.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      const { data, error: queryError, count: resultCount } = await request;
      if (!active) return;
      if (queryError) {
        setError(queryError.message);
        setListings([]);
        setTotal(0);
      }
      else {
        setListings((data ?? []) as ListingCardData[]);
        setTotal(resultCount ?? 0);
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
  }, [category, country, countryPreferenceLoaded, page, query, region]);

  const syncUrl = (updates: {
    query?: string;
    category?: string;
    country?: string;
    region?: string;
    page?: number;
  } = {}) => {
    const params = new URLSearchParams();
    const nextQuery = updates.query ?? query;
    const nextCategory = updates.category ?? category;
    const nextCountry = updates.country ?? country;
    const nextRegion = updates.region ?? region;
    const nextPage = updates.page ?? page;
    if (nextQuery.trim()) params.set("q", nextQuery.trim());
    if (nextCategory) params.set("category", nextCategory);
    if (nextCountry) params.set("country", nextCountry);
    if (nextRegion) params.set("region", nextRegion);
    if (nextPage > 1) params.set("page", String(nextPage));
    const pathname = initialView === "map" ? "/map" : "/explore";
    window.history.replaceState(
      null,
      "",
      `${pathname}${params.size ? `?${params.toString()}` : ""}`,
    );
  };

  const setCategoryFilter = (value: string) => {
    setCategory(value);
    setPage(1);
    syncUrl({ category: value, page: 1 });
  };

  const changePage = (nextPage: number) => {
    setPage(nextPage);
    syncUrl({ page: nextPage });
  };

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Make it a trip to remember</span>
        <h1>{initialView === "map" ? "Places on the map" : "Explore places & experiences"}</h1>
        <p>
          {initialView === "map"
            ? "Browse mapped stays and experiences across East Africa."
            : "Find a stay, a local adventure or something new to try."}
        </p>
      </div>
      <form
        className="search-panel search-panel-pill"
        action={initialView === "map" ? "/map" : "/explore"}
        style={{ marginBottom: 9 }}
      >
        <div className="search-field">
          <label className="visually-hidden" htmlFor="explore-search">
            Search destinations and places
          </label>
          <SearchSuggestionsInput
            id="explore-search"
            value={query}
            onChange={(value) => {
              setQuery(value);
              setPage(1);
            }}
            category={category || undefined}
            onSelectTerm={(term) => {
              setPage(1);
              syncUrl({ query: term, page: 1 });
            }}
            placeholder="Try a city, country or activity"
          />
        </div>
        <input name="category" type="hidden" value={category} />
        <input name="country" type="hidden" value={country} />
        <input name="region" type="hidden" value={region} />
        <button aria-label="Search places" className="button" type="submit">
          <Icon name="search" />
          Search
        </button>
      </form>
      <div className="explore-filters">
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
        <div className="filter-location-controls">
          <label>
            <span>Country</span>
            <select
              aria-label="Filter by country"
              value={country}
              onChange={(event) => {
                const nextCountry = event.target.value;
                setCountry(nextCountry);
                if (nextCountry) {
                  window.localStorage.setItem(SELECTED_COUNTRY_STORAGE_KEY, nextCountry);
                } else {
                  window.localStorage.removeItem(SELECTED_COUNTRY_STORAGE_KEY);
                }
                setRegion("");
                setPage(1);
                syncUrl({ country: nextCountry, region: "", page: 1 });
              }}
            >
              <option value="">All countries</option>
              {countries.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Region</span>
            <select
              aria-label="Filter by region"
              value={region}
              onChange={(event) => {
                const nextRegion = event.target.value;
                setRegion(nextRegion);
                setPage(1);
                syncUrl({ region: nextRegion, page: 1 });
              }}
            >
              <option value="">All regions</option>
              {regions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {filterOptionsError && (
        <p className="filter-options-error" role="status">
          Location filters are unavailable: {filterOptionsError}
        </p>
      )}
      <div className="results-toolbar">
        <p aria-live="polite">
          {total} {total === 1 ? "place" : "places"}
          {query.trim() ? ` matching “${query.trim()}”` : ""}
        </p>
        <div aria-label="Results view" className="view-toggle" role="group">
          <button
            aria-pressed={view === "list"}
            className={view === "list" ? "active" : ""}
            onClick={() => setView("list")}
            type="button"
          >
            List
          </button>
          <button
            aria-pressed={view === "map"}
            className={view === "map" ? "active" : ""}
            onClick={() => setView("map")}
            type="button"
          >
            Map
          </button>
        </div>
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
        <>
          {view === "map" ? (
            <div className="explore-map-view">
              <ExploreMap listings={listings} />
              <div className="map-result-rail">
                {listings.map((listing) => (
                  <ListingCard item={listing} key={listing.id} />
                ))}
              </div>
            </div>
          ) : (
            <div className="listing-grid">
              {listings.map((listing) => (
                <ListingCard item={listing} key={listing.id} />
              ))}
            </div>
          )}
          <Pagination
            page={page}
            pageCount={Math.ceil(total / PAGE_SIZE)}
            onPageChange={changePage}
          />
        </>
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
