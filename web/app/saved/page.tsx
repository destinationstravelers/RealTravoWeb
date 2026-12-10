"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ListingCard from "../../components/ListingCard";
import { useWishlist } from "../../components/WishlistProvider";
import Pagination from "../../components/Pagination";
import { getSupabase } from "../../lib/supabase";
import type { ListingCardData } from "../../lib/types";

const PAGE_SIZE = 12;

export default function SavedPage() {
  const { ids, ready, error: wishlistError } = useWishlist();
  const [listings, setListings] = useState<ListingCardData[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!ready) return;
      if (!ids.length) {
        setListings([]);
        setPage(1);
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error: queryError } = await getSupabase()
        .from("listing_cards")
        .select("*")
        .in("id", ids)
        .neq("category", "attraction")
        .neq("category", "event");
      if (!active) return;
      if (queryError) setError(queryError.message);
      else {
        const byId = new Map(
          ((data ?? []) as ListingCardData[]).map((listing) => [
            listing.id,
            listing,
          ]),
        );
        setListings(ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])));
        setPage(1);
        setError("");
      }
      setLoading(false);
    };

    void load().catch((loadError: unknown) => {
      if (!active) return;
      setError(
        loadError instanceof Error ? loadError.message : "Please try again.",
      );
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [ids, ready]);

  const visibleListings = listings.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Your shortlist</span>
        <h1>Saved places</h1>
        <p>Keep the places you love together for your next trip.</p>
      </div>
      {wishlistError && (
        <div className="message-card message-error" role="alert">
          Saved places could not be synchronized. {wishlistError}
        </div>
      )}
      {loading ? (
        <div className="empty-state" aria-live="polite">
          Loading your saved places…
        </div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load your saved places. {error}
        </div>
      ) : listings.length ? (
        <>
          <div className="listing-grid">
            {visibleListings.map((listing) => (
              <ListingCard item={listing} key={listing.id} />
            ))}
          </div>
          <Pagination
            page={page}
            pageCount={Math.ceil(listings.length / PAGE_SIZE)}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="empty-state">
          You haven&apos;t saved any places yet. Use the heart on a listing to
          add it here.{" "}
          <Link className="text-link" href="/explore">
            Explore places
          </Link>
        </div>
      )}
    </div>
  );
}
