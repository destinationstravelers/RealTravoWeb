"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { getSupabase } from "../lib/supabase";

type ListingInfo = {
  id: string;
  title: string;
  category: string;
};

const inquiryKinds = [
  ["availability", "Availability"],
  ["closed_hours", "Outside opening hours"],
  ["special_package", "Special package"],
  ["special_pricing", "Special price"],
] as const;
type InquiryKind = (typeof inquiryKinds)[number][0];

function isInquiryKind(value: string): value is InquiryKind {
  return inquiryKinds.some(([kind]) => kind === value);
}

function localDateValue() {
  const date = new Date();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export default function InquiryForm({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [listing, setListing] = useState<ListingInfo | null>(null);
  const [kind, setKind] = useState<InquiryKind>("availability");
  const [date, setDate] = useState(localDateValue);
  const [time, setTime] = useState("10:00");
  const [guests, setGuests] = useState(1);
  const [urgent, setUrgent] = useState(false);
  const [offeredPrice, setOfferedPrice] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!listingId) {
        setError("Choose a place before messaging a host.");
        setLoading(false);
        return;
      }
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!sessionData.session) {
        const next = `/inquiry?listing=${encodeURIComponent(listingId)}`;
        router.replace(`/sign-in?next=${encodeURIComponent(next)}`);
        return;
      }

      const { data, error: listingError } = await supabase
        .from("listing_cards")
        .select("id,title,category")
        .eq("id", listingId)
        .maybeSingle();
      if (listingError) throw listingError;
      if (!active) return;
      if (
        !data ||
        data.category === "attraction" ||
        data.category === "event"
      ) {
        setError("This place is not available for a host inquiry.");
      } else {
        setListing(data as ListingInfo);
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
  }, [listingId, router]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing) return;
    setError("");
    const numericOffer = offeredPrice.trim() ? Number(offeredPrice) : null;
    if (date < localDateValue()) {
      setError("Choose a date that has not passed.");
      return;
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > 500) {
      setError("Enter a guest count between 1 and 500.");
      return;
    }
    if (numericOffer !== null && (!Number.isFinite(numericOffer) || numericOffer < 0)) {
      setError("Enter a valid offered price.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) {
        router.replace(
          `/sign-in?next=${encodeURIComponent(`/inquiry?listing=${listingId}`)}`,
        );
        return;
      }
      const { error: insertError } = await supabase.from("inquiries").insert({
        listing_id: listing.id,
        guest_id: user.id,
        kind,
        visit_date: date,
        visit_time: `${time}:00`,
        guests,
        urgent,
        offered_price: numericOffer,
        note: note.trim() || null,
      });
      if (insertError) throw insertError;
      setSent(true);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Your message could not be sent.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-width content-section">
        <div className="empty-state" aria-live="polite">Loading inquiry form…</div>
      </div>
    );
  }
  if (error && !listing) {
    return (
      <div className="page-width content-section">
        <div className="message-card message-error" role="alert">{error}</div>
      </div>
    );
  }
  if (!listing) return null;

  return (
    <div className="page-width form-page">
      <div className="form-layout">
        <section className="form-card">
          <span className="eyebrow">Contact the host</span>
          <h1>Ask about {listing.title}</h1>
          {sent ? (
            <div className="message-card" role="status">
              Your inquiry was sent. Track its status in your messages.
              <p style={{ marginTop: 16 }}>
                <Link className="text-link" href="/messages">View messages</Link>
                {" · "}
                <Link className="text-link" href={`/listing/${listing.id}`}>Return to the listing</Link>
              </p>
            </div>
          ) : (
            <form className="form-stack" onSubmit={submit}>
              <div className="form-field">
                <label htmlFor="inquiry-kind">What do you want to ask?</label>
                <select
                  id="inquiry-kind"
                  onChange={(event) => {
                    if (isInquiryKind(event.target.value)) {
                      setKind(event.target.value);
                    }
                  }}
                  value={kind}
                >
                  {inquiryKinds.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="inquiry-date">Visit date</label>
                  <input
                    id="inquiry-date"
                    min={localDateValue()}
                    onChange={(event) => setDate(event.target.value)}
                    required
                    type="date"
                    value={date}
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="inquiry-time">Visit time</label>
                  <input
                    id="inquiry-time"
                    onChange={(event) => setTime(event.target.value)}
                    required
                    type="time"
                    value={time}
                  />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="inquiry-guests">Guests</label>
                <input
                  id="inquiry-guests"
                  max={500}
                  min={1}
                  onChange={(event) => setGuests(Number(event.target.value))}
                  required
                  type="number"
                  value={guests}
                />
              </div>
              {(kind === "special_pricing" || kind === "special_package") && (
                <div className="form-field">
                  <label htmlFor="inquiry-offer">Your offered price (USD, optional)</label>
                  <input
                    id="inquiry-offer"
                    min={0}
                    onChange={(event) => setOfferedPrice(event.target.value)}
                    step="0.01"
                    type="number"
                    value={offeredPrice}
                  />
                </div>
              )}
              <div className="form-field">
                <label htmlFor="inquiry-note">Message (max 200 characters)</label>
                <textarea
                  id="inquiry-note"
                  maxLength={200}
                  onChange={(event) => setNote(event.target.value)}
                  value={note}
                />
              </div>
              <label className="form-check">
                <input
                  checked={urgent}
                  onChange={(event) => setUrgent(event.target.checked)}
                  type="checkbox"
                />
                <span>Urgent inquiry (host reply within 6 hours)</span>
              </label>
              {error && <div className="message-card message-error" role="alert">{error}</div>}
              <button className="button" disabled={submitting} type="submit">
                {submitting ? "Sending…" : "Send inquiry"}
              </button>
            </form>
          )}
        </section>
        <aside className="form-side">
          <h2>Message securely</h2>
          <p>
            Share your plans with the host without publishing private contact
            details. You can ask about availability, hours, packages, or price.
          </p>
        </aside>
      </div>
    </div>
  );
}
