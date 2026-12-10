"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { categoryName } from "../lib/categories";
import { getSupabase } from "../lib/supabase";
import Icon from "./Icon";

const RECENT_SEARCH_KEY = "realtravo:recent-searches:v1";

type SearchSuggestion = {
  kind: string;
  label: string;
  category: string | null;
  listing_id: string | null;
  activity_id?: string | null;
  venue_title?: string | null;
  region?: string | null;
  country?: string | null;
};

type Props = {
  id: string;
  value: string;
  placeholder: string;
  category?: string;
  onChange: (value: string) => void;
  onSelectTerm: (term: string) => void;
};

function getRows(value: unknown): SearchSuggestion[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (row): row is SearchSuggestion =>
      typeof row === "object" &&
      row !== null &&
      typeof row.kind === "string" &&
      typeof row.label === "string" &&
      (row.category === null || typeof row.category === "string") &&
      (row.listing_id === null || typeof row.listing_id === "string") &&
      (row.activity_id === undefined || row.activity_id === null || typeof row.activity_id === "string") &&
      (row.venue_title === undefined || row.venue_title === null || typeof row.venue_title === "string") &&
      (row.region === undefined || row.region === null || typeof row.region === "string") &&
      (row.country === undefined || row.country === null || typeof row.country === "string"),
  );
}

function getStrings(value: unknown, key: "term" | "label") {
  if (!Array.isArray(value)) return [];
  return value.flatMap((row) =>
    typeof row === "object" &&
    row !== null &&
    key in row &&
    typeof row[key] === "string"
      ? [row[key]]
      : [],
  );
}

export default function SearchSuggestionsInput({
  id,
  value,
  placeholder,
  category,
  onChange,
  onSelectTerm,
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [popular, setPopular] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [featured, setFeatured] = useState<SearchSuggestion[]>([]);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let active = true;
    const loadSuggestions = async () => {
      try {
        const saved = window.localStorage.getItem(RECENT_SEARCH_KEY);
        const parsed: unknown = saved ? JSON.parse(saved) : [];
        if (active && Array.isArray(parsed)) {
          setRecent(
            parsed.filter(
              (term): term is string => typeof term === "string",
            ),
          );
        }
      } catch (storageError) {
        if (active) {
          setError(
            storageError instanceof Error
              ? storageError.message
              : "Recent searches could not be loaded.",
          );
        }
      }

      const supabase = getSupabase();
      const [popularResult, locationResult, listingResult] = await Promise.all([
        supabase.rpc("popular_searches", { lim: 6 }),
        supabase.rpc("popular_locations", { lim: 8 }),
        supabase
          .from("listing_cards")
          .select("id,title,category,region")
          .neq("category", "attraction")
          .neq("category", "event")
          .order("rating_avg", { ascending: false })
          .limit(5),
      ]);
      if (!active) return;
      const failed = popularResult.error || locationResult.error || listingResult.error;
      if (failed) setError(failed.message);
      else setError("");
      setPopular(getStrings(popularResult.data, "term"));
      setLocations(getStrings(locationResult.data, "label"));
      setFeatured(
        (listingResult.data ?? []).map((item) => ({
          kind: "listing",
          label: item.title,
          category: item.category,
          listing_id: item.id,
        })),
      );
    };

    void loadSuggestions().catch((loadError: unknown) => {
      if (active) {
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Search suggestions could not be loaded.",
        );
      }
    });
    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 680px)").matches) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    const term = value.trim();
    if (!open || term.length < 2) {
      setSuggestions([]);
      return;
    }
    let active = true;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const [searchResult, activityResult] = await Promise.all([
            getSupabase().rpc("search_suggestions", { q: term, lim: 10 }),
            getSupabase()
              .from("listing_prices")
              .select("id,label,listing_id,listings!inner(title,category)")
              .eq("kind", "activity")
              .eq("is_available", true)
              .in("listings.category", ["hotel", "resort", "campsite"])
              .ilike("label", `%${term}%`)
              .limit(6),
          ]);
          if (!active) return;
          type JoinedActivity = {
            id: string;
            label: string;
            listing_id: string;
            listings:
              | { title: string; category: string }
              | { title: string; category: string }[]
              | null;
          };
          const activityRows = ((activityResult.data ?? []) as JoinedActivity[])
            .flatMap((activity) => {
              const venue = Array.isArray(activity.listings)
                ? activity.listings[0]
                : activity.listings;
              return venue
                ? [{
                    kind: "activity",
                    label: activity.label,
                    category: venue.category,
                    listing_id: activity.listing_id,
                    activity_id: activity.id,
                    venue_title: venue.title,
                  }]
                : [];
            });
          const rows = [
            ...getRows(searchResult.data),
            ...activityRows,
          ].filter(
            (suggestion) =>
              suggestion.category !== "attraction" &&
              suggestion.category !== "event" &&
              (!category ||
                !["listing", "activity"].includes(suggestion.kind) ||
                suggestion.category === category),
          );
          const queryError = searchResult.error || activityResult.error;
          if (queryError) setError(queryError.message);
          else setError("");
          if (queryError && !rows.length) {
            setSuggestions([]);
            return;
          }
          const listingIds = rows.flatMap((row) =>
            ["listing", "activity"].includes(row.kind) && row.listing_id
              ? [row.listing_id]
              : [],
          );
          if (listingIds.length) {
            const { data: listingLocations, error: locationError } =
              await getSupabase()
                .from("listing_cards")
                .select("id,region,country")
                .in("id", listingIds);
            if (!active) return;
            if (locationError) {
              setError(locationError.message);
              setSuggestions(rows);
              return;
            }
            const locationsById = new Map(
              (listingLocations ?? []).map((listing) => [
                listing.id,
                { region: listing.region, country: listing.country },
              ]),
            );
            setSuggestions(
              rows.map((row) => ({
                ...row,
                ...(row.listing_id ? locationsById.get(row.listing_id) : {}),
              })),
            );
          } else {
            setSuggestions(rows);
          }
        } catch (queryError) {
          if (active) {
            setError(
              queryError instanceof Error
                ? queryError.message
                : "Search suggestions could not be loaded.",
            );
          }
        }
      })();
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, open, value]);

  const remember = useCallback((term: string) => {
    const next = [
      term,
      ...recent.filter((item) => item.toLowerCase() !== term.toLowerCase()),
    ].slice(0, 8);
    setRecent(next);
    try {
      window.localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(next));
    } catch (storageError) {
      setError(
        storageError instanceof Error
          ? storageError.message
          : "Recent searches could not be saved.",
      );
    }
    void (async () => {
      try {
        const { error: logError } = await getSupabase().rpc("log_search", {
          p_term: term,
        });
        if (logError) setError(logError.message);
      } catch (logError) {
        setError(
          logError instanceof Error
            ? logError.message
            : "This search could not be saved.",
        );
      }
    })();
  }, [recent]);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const rememberSubmittedSearch = () => {
      const term = value.trim();
      if (term.length >= 2) remember(term);
    };
    form.addEventListener("submit", rememberSubmittedSearch);
    return () => form.removeEventListener("submit", rememberSubmittedSearch);
  }, [remember, value]);

  const selectTerm = (term: string) => {
    remember(term);
    onChange(term);
    onSelectTerm(term);
    setOpen(false);
  };

  const selectListing = (suggestion: SearchSuggestion) => {
    if (!suggestion.listing_id) return;
    remember(suggestion.label);
    setOpen(false);
    if (suggestion.activity_id) {
      router.push(
        `/listing/${encodeURIComponent(suggestion.listing_id)}/activity/${encodeURIComponent(suggestion.activity_id)}`,
      );
      return;
    }
    router.push(`/listing/${encodeURIComponent(suggestion.listing_id)}`);
  };

  const clearRecent = () => {
    setRecent([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCH_KEY);
    } catch (storageError) {
      setError(
        storageError instanceof Error
          ? storageError.message
          : "Recent searches could not be cleared.",
      );
    }
  };

  const renderTerms = (title: string, terms: string[], icon: string) =>
    terms.length > 0 ? (
      <section className="suggestion-group">
        <h3>{title}</h3>
        {terms.map((term) => (
          <button
            className="suggestion-row"
            key={`${title}-${term}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => selectTerm(term)}
            type="button"
          >
            <span aria-hidden="true">{icon}</span>
            {term}
          </button>
        ))}
      </section>
    ) : null;

  const renderListings = (title: string, rows: SearchSuggestion[]) =>
    rows.length > 0 ? (
      <section className="suggestion-group">
        <h3>{title}</h3>
        {rows.map((suggestion, index) => (
          <button
            className="suggestion-row"
            key={`${suggestion.listing_id || suggestion.label}-${index}`}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => selectListing(suggestion)}
            type="button"
          >
            <span aria-hidden="true">⌖</span>
            <span className="suggestion-label">
              {suggestion.label}
              {suggestion.activity_id ? (
                <small>Activity at {suggestion.venue_title}</small>
              ) : suggestion.category ? (
                <small>{categoryName(suggestion.category)}</small>
              ) : null}
            </span>
            {(suggestion.region || suggestion.country) && (
              <small className="suggestion-location">
                {[suggestion.region, suggestion.country]
                  .filter(Boolean)
                  .join(", ")}
              </small>
            )}
          </button>
        ))}
      </section>
    ) : null;

  const listingSuggestions = suggestions.filter(
    (suggestion) => suggestion.kind === "listing",
  );
  const activitySuggestions = suggestions.filter(
    (suggestion) => suggestion.kind === "activity",
  );
  const placeSuggestions = suggestions
    .filter(
      (suggestion) =>
        suggestion.kind !== "listing" && suggestion.kind !== "activity",
    )
    .map((suggestion) => suggestion.label);
  const visibleFeatured = category
    ? featured.filter((suggestion) => suggestion.category === category)
    : featured;
  const hasSuggestions =
    value.trim().length >= 2
      ? suggestions.length > 0
      : recent.length + popular.length + locations.length + visibleFeatured.length > 0;

  return (
    <div className="search-suggest-anchor">
      <div className="search-input-row">
        <div className="search-input-wrap">
          <Icon name="search" />
          <input
            autoComplete="off"
            id={id}
            name="q"
            ref={inputRef}
            aria-controls={`${id}-suggestions`}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onChange={(event) => onChange(event.target.value)}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
            }}
            placeholder={placeholder}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={open}
            value={value}
          />
        </div>
        {open && (
          <button
            className="search-cancel"
            onClick={() => {
              setOpen(false);
              inputRef.current?.blur();
            }}
            type="button"
          >
            Cancel
          </button>
        )}
      </div>
      {open && (
        <div
          className="search-suggestion-panel"
          id={`${id}-suggestions`}
          role="listbox"
        >
          {value.trim().length >= 2 ? (
            <>
              {renderTerms("Locations", placeSuggestions, "⌖")}
              {renderListings("Activities", activitySuggestions)}
              {renderListings("Places and experiences", listingSuggestions)}
              {!hasSuggestions && (
                <p className="suggestion-empty">
                  No suggestions. Press Search to see matching results.
                </p>
              )}
            </>
          ) : (
            <>
              {recent.length > 0 && (
                <section className="suggestion-group">
                  <div className="suggestion-group-heading">
                    <h3>Recent searches</h3>
                    <button onClick={clearRecent} type="button">Clear</button>
                  </div>
                  {recent.map((term) => (
                    <button
                      className="suggestion-row"
                      key={`recent-${term}`}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => selectTerm(term)}
                      type="button"
                    >
                      <span aria-hidden="true">◷</span>{term}
                    </button>
                  ))}
                </section>
              )}
              {renderTerms("Popular searches", popular, "↗")}
              {renderTerms("Popular locations", locations, "⌖")}
              {renderListings("Places to explore", visibleFeatured)}
            </>
          )}
          {error && <p className="suggestion-error" role="status">{error}</p>}
        </div>
      )}
    </div>
  );
}
