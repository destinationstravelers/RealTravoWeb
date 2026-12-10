"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "../../lib/supabase";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 10;

type TripRow = {
  id: string;
  status: string;
  payment_status: string;
  start_date: string | null;
  end_date: string | null;
  total: number;
  created_at: string;
  listings:
    | { title: string; category: string; photos: string[] | null }
    | { title: string; category: string; photos: string[] | null }[]
    | null;
};

export default function MyTripsPage() {
  const router = useRouter();
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      const supabase = getSupabase();
      const { data: authData } = await supabase.auth.getSession();
      if (!authData.session) {
        router.replace(
          `/sign-in?next=${encodeURIComponent("/my-trips")}`,
        );
        return;
      }
      const { data, error: queryError, count } = await supabase
        .from("bookings")
        .select(
          "id,status,payment_status,start_date,end_date,total,created_at,listings(title,category,photos)",
          { count: "exact" },
        )
        .eq("user_id", authData.session.user.id)
        .order("created_at", { ascending: false })
        .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
      if (!active) return;
      if (queryError) setError(queryError.message);
      else {
        setTrips((data ?? []) as TripRow[]);
        setTotal(count ?? 0);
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
  }, [page, router]);

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Your travel plans</span>
        <h1>My trips</h1>
        <p>Keep track of your booking requests and upcoming plans.</p>
      </div>
      {loading ? (
        <div className="empty-state" aria-live="polite">
          Loading your trips…
        </div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load your trips. {error}
        </div>
      ) : trips.length ? (
        <>
          <div className="trip-list">
            {trips.map((trip) => {
              const listing = Array.isArray(trip.listings)
                ? trip.listings[0]
                : trip.listings;
              return (
                <article className="trip-card" key={trip.id}>
                  <div>
                    <h2>{listing?.title || "Your booking"}</h2>
                    <p>
                      {trip.start_date || "Date to be confirmed"}
                      {trip.end_date && trip.end_date !== trip.start_date
                        ? ` – ${trip.end_date}`
                        : ""}
                      {" · "}Booking #{trip.id.slice(0, 8)}
                    </p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span className="status-pill">{trip.status}</span>
                    <span className="status-pill">{trip.payment_status}</span>
                  </div>
                </article>
              );
            })}
          </div>
          <Pagination
            page={page}
            pageCount={Math.ceil(total / PAGE_SIZE)}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="empty-state">
          You don&apos;t have any trips yet.{" "}
          <Link className="text-link" href="/explore">
            Explore places
          </Link>{" "}
          to plan your next one.
        </div>
      )}
    </div>
  );
}
