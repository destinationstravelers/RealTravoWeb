"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "../lib/supabase";
import Pagination from "./Pagination";

const PAGE_SIZE = 8;

type HostListing = {
  id: string;
  title: string;
  category: string;
  status: string;
  rating_avg: number;
  rating_count: number;
};

type HostBooking = {
  id: string;
  listing_id: string;
  total: number;
  commission: number;
  status: string;
  payment_status: string;
  guests: number;
  start_date: string | null;
  created_at: string;
  listings:
    | { title: string }
    | { title: string }[]
    | null;
  booking_items: {
    label: string;
    listing_prices:
      | { kind: string }
      | { kind: string }[]
      | null;
  }[] | null;
};

function isFacilityBooking(booking: HostBooking) {
  return booking.booking_items?.some((item) => {
    const price = Array.isArray(item.listing_prices)
      ? item.listing_prices[0]
      : item.listing_prices;
    return price?.kind === "facility";
  }) ?? false;
}

type HostInquiry = {
  id: string;
  listing_id: string;
  kind: string;
  visit_date: string;
  visit_time: string;
  guests: number;
  urgent: boolean;
  offered_price: number | null;
  note: string | null;
  created_at: string;
  status: string;
  listings:
    | { title: string }
    | { title: string }[]
    | null;
};

type Provider = {
  category: string;
  business_name: string;
  verification: string;
};

export default function HostDashboard() {
  const router = useRouter();
  const [provider, setProvider] = useState<Provider | null>(null);
  const [listings, setListings] = useState<HostListing[]>([]);
  const [bookings, setBookings] = useState<HostBooking[]>([]);
  const [inquiries, setInquiries] = useState<HostInquiry[]>([]);
  const [listingsPage, setListingsPage] = useState(1);
  const [inquiriesPage, setInquiriesPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [inquiryError, setInquiryError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [respondingId, setRespondingId] = useState("");
  const [respondingBookingId, setRespondingBookingId] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) {
        router.replace(`/sign-in?next=${encodeURIComponent("/host")}`);
        return;
      }

      const { data: providerData, error: providerError } = await supabase
        .from("providers")
        .select("category,business_name,verification")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (providerError) throw providerError;
      if (!active) return;
      setProvider(providerData as Provider | null);
      if (!providerData) {
        setListings([]);
        setBookings([]);
        setLoading(false);
        return;
      }

      const { data: listingData, error: listingError } = await supabase
        .from("listings")
        .select("id,title,category,status,rating_avg,rating_count")
        .eq("owner_id", user.id)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (listingError) throw listingError;
      const hostListings = (listingData ?? []) as HostListing[];
      if (!active) return;
      setListings(hostListings);

      if (hostListings.length) {
        const listingIds = hostListings.map((listing) => listing.id);
        const [bookingResult, inquiryResult] = await Promise.all([
          supabase
            .from("bookings")
            .select("id,listing_id,total,commission,status,payment_status,guests,start_date,created_at,listings(title),booking_items(label,listing_prices(kind))")
            .in("listing_id", listingIds)
            .order("created_at", { ascending: false }),
          supabase
            .from("inquiries")
            .select("id,listing_id,kind,visit_date,visit_time,guests,urgent,offered_price,note,created_at,status,listings(title)")
            .in("listing_id", listingIds)
            .order("created_at", { ascending: false }),
        ]);
        if (bookingResult.error) throw bookingResult.error;
        if (inquiryResult.error) throw inquiryResult.error;
        if (!active) return;
        setBookings((bookingResult.data ?? []) as HostBooking[]);
        setInquiries((inquiryResult.data ?? []) as HostInquiry[]);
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
  }, [router]);

  useEffect(() => {
    if (loading || !window.location.hash) return;
    requestAnimationFrame(() => {
      document
        .getElementById(decodeURIComponent(window.location.hash.slice(1)))
        ?.scrollIntoView();
    });
  }, [loading, provider]);

  const paidBookings = bookings.filter(
    (booking) =>
      booking.payment_status === "paid" &&
      ["accepted", "completed"].includes(booking.status),
  );
  const sales = paidBookings.reduce(
    (sum, booking) => sum + Number(booking.total),
    0,
  );
  const earnings = paidBookings.reduce(
    (sum, booking) =>
      sum + Number(booking.total) - Number(booking.commission),
    0,
  );

  const respondToInquiry = async (id: string, accepted: boolean) => {
    setInquiryError("");
    setRespondingId(id);
    try {
      const { error: responseError } = await getSupabase().rpc(
        "respond_inquiry_web",
        { p_id: id, p_accept: accepted },
      );
      if (responseError) throw new Error(responseError.message);
      setInquiries((current) =>
        current.map((inquiry) =>
          inquiry.id === id
            ? { ...inquiry, status: accepted ? "accepted" : "declined" }
            : inquiry,
        ),
      );
    } catch (responseError) {
      setInquiryError(
        responseError instanceof Error
          ? responseError.message
          : "Could not respond to the inquiry.",
      );
    } finally {
      setRespondingId("");
    }
  };

  const respondToFacilityBooking = async (id: string, accepted: boolean) => {
    setBookingError("");
    setRespondingBookingId(id);
    try {
      const { error: responseError } = await getSupabase().rpc(
        "respond_booking",
        { p_booking: id, p_accept: accepted, p_reason: null },
      );
      if (responseError) throw new Error(responseError.message);
      setBookings((current) =>
        current.map((booking) =>
          booking.id === id
            ? { ...booking, status: accepted ? "accepted" : "declined" }
            : booking,
        ),
      );
    } catch (responseError) {
      setBookingError(
        responseError instanceof Error
          ? responseError.message
          : "Could not respond to the facility booking.",
      );
    } finally {
      setRespondingBookingId("");
    }
  };

  const pendingFacilityBookings = bookings.filter(
    (booking) => booking.status === "pending" && isFacilityBooking(booking),
  );

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Manage your hosting</span>
        <h1>Host dashboard</h1>
        <p>Review your listings, bookings, sales, and earnings.</p>
      </div>
      {loading ? (
        <div className="empty-state" aria-live="polite">Loading your host account…</div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load your host account. {error}
        </div>
      ) : !provider ? (
        <section className="panel host-onboarding">
          <h2>Start hosting with RealTravo</h2>
          <p>
            Host applications require identity and business verification. See
            the requirements and next steps before you apply.
          </p>
          <Link className="button" href="/become-a-host">Become a host</Link>
        </section>
      ) : (
        <>
          <section className="panel">
            <h2>{provider.business_name}</h2>
            <p>{provider.category} · Application {provider.verification}</p>
          </section>
          <section className="host-stats" id="sales">
            <article className="panel">
              <span>Total sales</span>
              <strong>{new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(sales)}</strong>
            </article>
            <article className="panel">
              <span>Your earnings</span>
              <strong>{new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(earnings)}</strong>
            </article>
            <article className="panel">
              <span>Bookings</span>
              <strong>{bookings.length}</strong>
            </article>
          </section>
          <section className="host-listings" id="facility-bookings">
            <div className="section-heading">
              <div>
                <h2>Facility booking approvals</h2>
                <p>Facility requests stay pending until you approve or decline them.</p>
              </div>
            </div>
            {bookingError && (
              <div className="message-card message-error" role="alert">{bookingError}</div>
            )}
            {pendingFacilityBookings.length ? (
              <div className="host-listing-list">
                {pendingFacilityBookings.map((booking) => {
                  const listing = Array.isArray(booking.listings)
                    ? booking.listings[0]
                    : booking.listings;
                  const facilities = (booking.booking_items ?? [])
                    .filter((item) => {
                      const price = Array.isArray(item.listing_prices)
                        ? item.listing_prices[0]
                        : item.listing_prices;
                      return price?.kind === "facility";
                    })
                    .map((item) => item.label);
                  return (
                    <article className="trip-card" key={booking.id}>
                      <div>
                        <h3>{listing?.title || "Your listing"}</h3>
                        <p>
                          {facilities.join(", ")} · {booking.start_date || "Date to be confirmed"} · {booking.guests} guests
                        </p>
                        <p>
                          Total: {new Intl.NumberFormat("en", {
                            style: "currency",
                            currency: "USD",
                            maximumFractionDigits: 0,
                          }).format(Number(booking.total))}
                        </p>
                      </div>
                      <div className="host-inquiry-actions">
                        <span className="status-pill">Pending approval</span>
                        <button
                          className="button button-secondary"
                          disabled={!!respondingBookingId}
                          onClick={() => void respondToFacilityBooking(booking.id, true)}
                          type="button"
                        >
                          {respondingBookingId === booking.id ? "Approving…" : "Approve"}
                        </button>
                        <button
                          className="button button-secondary"
                          disabled={!!respondingBookingId}
                          onClick={() => void respondToFacilityBooking(booking.id, false)}
                          type="button"
                        >
                          {respondingBookingId === booking.id ? "Responding…" : "Decline"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="empty-state">No facility bookings need approval.</div>
            )}
          </section>
          <section className="host-listings" id="listings">
            <div className="section-heading">
              <div><h2>My listings</h2><p>{listings.length} active or pending listings</p></div>
              <Link className="text-link" href="/become-a-host">Host help</Link>
            </div>
            {listings.length ? (
              <div className="host-listing-list">
                {listings
                  .slice((listingsPage - 1) * PAGE_SIZE, listingsPage * PAGE_SIZE)
                  .map((listing) => (
                  <article className="trip-card" key={listing.id}>
                    <div>
                      <h3>{listing.title}</h3>
                      <p>{listing.category} · ★ {Number(listing.rating_avg).toFixed(1)} ({listing.rating_count})</p>
                    </div>
                    <span className="status-pill">{listing.status}</span>
                  </article>
                  ))}
              </div>
            ) : (
              <div className="empty-state">You haven&apos;t published a listing yet.</div>
            )}
            <Pagination
              page={listingsPage}
              pageCount={Math.ceil(listings.length / PAGE_SIZE)}
              onPageChange={setListingsPage}
            />
          </section>
          <section className="host-listings" id="inquiries">
            <div className="section-heading">
              <div><h2>Guest messages</h2><p>Questions sent from your listing pages</p></div>
            </div>
            {inquiryError && (
              <div className="message-card message-error" role="alert">{inquiryError}</div>
            )}
            {inquiries.length ? (
              <div className="host-listing-list">
                {inquiries
                  .slice((inquiriesPage - 1) * PAGE_SIZE, inquiriesPage * PAGE_SIZE)
                  .map((inquiry) => {
                  const listing = Array.isArray(inquiry.listings)
                    ? inquiry.listings[0]
                    : inquiry.listings;
                  return (
                    <article className="trip-card" key={inquiry.id}>
                      <div>
                        <h3>{listing?.title || "Your listing"}</h3>
                        <p>
                          {inquiry.kind.replaceAll("_", " ")} · {inquiry.visit_date} ·{" "}
                          {inquiry.visit_time.slice(0, 5)} · {inquiry.guests} guests
                          {inquiry.urgent ? " · Urgent" : ""}
                          {inquiry.offered_price
                            ? ` · offer ${new Intl.NumberFormat("en", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(inquiry.offered_price)}`
                            : ""}
                        </p>
                        {inquiry.note && <p className="host-inquiry-note">{inquiry.note}</p>}
                      </div>
                      <div className="host-inquiry-actions">
                        <span className="status-pill">{inquiry.status}</span>
                        {inquiry.status === "pending" && (
                          <>
                            <button
                              className="button button-secondary"
                              disabled={!!respondingId}
                              onClick={() => void respondToInquiry(inquiry.id, true)}
                              type="button"
                            >
                              {respondingId === inquiry.id ? "Responding…" : "Accept"}
                            </button>
                            <button
                              className="button button-secondary"
                              disabled={!!respondingId}
                              onClick={() => void respondToInquiry(inquiry.id, false)}
                              type="button"
                            >
                              Decline
                            </button>
                          </>
                        )}
                        <time dateTime={inquiry.created_at}>
                          {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(inquiry.created_at))}
                        </time>
                      </div>
                    </article>
                  );
                  })}
              </div>
            ) : (
              <div className="empty-state">No guest messages yet.</div>
            )}
            <Pagination
              page={inquiriesPage}
              pageCount={Math.ceil(inquiries.length / PAGE_SIZE)}
              onPageChange={setInquiriesPage}
            />
          </section>
        </>
      )}
    </div>
  );
}
