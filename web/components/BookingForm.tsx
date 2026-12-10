"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { categoryName, categoryPhotos, imageUrl, money } from "../lib/categories";
import { getSupabase } from "../lib/supabase";
import type { ListingData, ListingPrice } from "../lib/types";

type Props = {
  listingId: string;
  initialPriceId: string;
};

function localDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateOffset(date: string, days: number) {
  const result = new Date(`${date}T12:00:00`);
  result.setDate(result.getDate() + days);
  return localDate(result);
}

function dateNights(start: string, end: string) {
  return Math.max(
    1,
    Math.round(
      (new Date(`${end}T12:00:00`).getTime() -
        new Date(`${start}T12:00:00`).getTime()) /
        86_400_000,
    ),
  );
}

function scheduleIssue(listing: ListingData, date: string, time: string) {
  const visit = new Date(`${date}T${time}:00`);
  if (visit.getTime() < Date.now()) return "Choose a time that has not passed.";
  if (
    listing.schedule_type === "range" &&
    listing.starts_on &&
    listing.ends_on &&
    (date < listing.starts_on.slice(0, 10) ||
      date > listing.ends_on.slice(0, 10))
  ) {
    return `This place is available from ${listing.starts_on.slice(0, 10)} to ${listing.ends_on.slice(0, 10)}.`;
  }
  if (
    listing.schedule_type === "tour" &&
    listing.starts_on &&
    date !== listing.starts_on.slice(0, 10)
  ) {
    return `This tour starts on ${listing.starts_on.slice(0, 10)}.`;
  }
  const fixedDate = (
    listing.event_date ??
    (listing.schedule_type === "one_time" ? listing.starts_on : null)
  )?.slice(0, 10);
  if (
    (listing.category === "event" || listing.schedule_type === "one_time") &&
    fixedDate &&
    date !== fixedDate
  ) {
    return `This takes place on ${fixedDate}.`;
  }
  if (
    listing.category === "event" ||
    listing.schedule_type === "tour" ||
    listing.schedule_type === "one_time"
  ) {
    return null;
  }

  const weekday = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"][
    new Date(`${date}T12:00:00`).getDay()
  ];
  const hours = listing.opening_hours?.[weekday];
  if (hours?.closed || (listing.open_days && !listing.open_days.includes(weekday))) {
    return "This place is closed on that day.";
  }
  const open = hours?.open ?? listing.open_time?.slice(0, 5);
  const close = hours?.close ?? listing.close_time?.slice(0, 5);
  if (open && close && (time < open || time > close)) {
    return `This place is open ${open}–${close} on that day.`;
  }
  return null;
}

export default function BookingForm({ listingId, initialPriceId }: Props) {
  const router = useRouter();
  const [listing, setListing] = useState<ListingData | null>(null);
  const [prices, setPrices] = useState<ListingPrice[]>([]);
  const [offers, setOffers] = useState<
    { title: string; percent_off: number; starts_on: string; ends_on: string; weekend_only: boolean }[]
  >([]);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [userId, setUserId] = useState("");
  const [email, setEmail] = useState("");
  const [date, setDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [guestCount, setGuestCount] = useState(1);
  const [localAdults, setLocalAdults] = useState(1);
  const [localChildren, setLocalChildren] = useState(0);
  const [foreignAdults, setForeignAdults] = useState(0);
  const [foreignChildren, setForeignChildren] = useState(0);
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [pickup, setPickup] = useState(false);
  const [pickupLocation, setPickupLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookingId, setBookingId] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!listingId) {
        setError("Choose a place before requesting a booking.");
        setLoading(false);
        return;
      }

      const supabase = getSupabase();
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        const next = `/booking?listing=${encodeURIComponent(listingId)}${initialPriceId ? `&price=${encodeURIComponent(initialPriceId)}` : ""}`;
        router.replace(`/sign-in?next=${encodeURIComponent(next)}`);
        return;
      }
      if (!active) return;
      const { data: pendingLegal, error: legalError } =
        await supabase.rpc("pending_legal");
      if (legalError) throw legalError;
      if (pendingLegal?.length) {
        const next = `/booking?listing=${encodeURIComponent(listingId)}${initialPriceId ? `&price=${encodeURIComponent(initialPriceId)}` : ""}`;
        router.replace(`/consent?next=${encodeURIComponent(next)}`);
        return;
      }
      setUserId(sessionData.session.user.id);
      setEmail(sessionData.session.user.email ?? "");

      const [listingResult, priceResult, offerResult] = await Promise.all([
        supabase
          .from("listings")
          .select("*, providers(business_name)")
          .eq("id", listingId)
          .single(),
        supabase
          .from("listing_prices")
          .select("*")
          .eq("listing_id", listingId)
          .eq("is_available", true)
          .order("price"),
        supabase.from("offers").select("*").eq("listing_id", listingId),
      ]);
      if (!active) return;
      if (listingResult.error) {
        setError(listingResult.error.message);
        setLoading(false);
        return;
      }
      if (priceResult.error) {
        setError(priceResult.error.message);
        setLoading(false);
        return;
      }
      if (offerResult.error) {
        setError(offerResult.error.message);
        setLoading(false);
        return;
      }
      const data = listingResult.data as ListingData;
      if (data.category === "attraction") {
        setError("This listing is no longer available.");
        setLoading(false);
        return;
      }
      const availablePrices = (priceResult.data ?? []) as ListingPrice[];
      setListing(data);
      setPrices(availablePrices);
      setOffers(offerResult.data ?? []);
      const today = localDate(new Date());
      const fixedDate = (
        data.event_date ??
        (data.schedule_type === "tour" ||
        data.schedule_type === "one_time" ||
        data.category === "event"
          ? data.starts_on
          : null)
      )?.slice(0, 10);
      const rangeStart =
        data.schedule_type === "range" && data.starts_on
          ? data.starts_on.slice(0, 10)
          : null;
      const selectedDate = fixedDate || (rangeStart && rangeStart > today ? rangeStart : today);
      setDate(selectedDate);
      setEndDate(dateOffset(selectedDate, 1));
      if (initialPriceId && availablePrices.some((price) => price.id === initialPriceId)) {
        setQuantities({ [initialPriceId]: 1 });
      } else {
        const required = availablePrices.find(
          (price) => price.kind === "room" && price.is_optional !== true,
        );
        if (required) setQuantities({ [required.id]: 1 });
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
  }, [initialPriceId, listingId, router]);

  const isStay =
    !!listing &&
    (["hotel", "resort", "campsite"].includes(listing.category) ||
      !!listing.accommodation_available ||
      prices.some((price) => price.kind === "room"));
  const hasGuestBreakdown =
    !!listing &&
    ["hotel", "resort", "campsite"].includes(listing.category);
  const adults = hasGuestBreakdown ? localAdults + foreignAdults : guestCount;
  const children = hasGuestBreakdown ? localChildren + foreignChildren : 0;
  const guests = adults + children;
  const audienceGuests: Record<string, number> = {
    adult: adults,
    child: children,
    foreigner: foreignAdults + foreignChildren,
    resident: localAdults + localChildren,
    local_adult: localAdults,
    local_child: localChildren,
    foreign_adult: foreignAdults,
    foreign_child: foreignChildren,
  };
  const nights = isStay && date && endDate ? dateNights(date, endDate) : 1;
  const selectedPrices = useMemo(
    () => prices.filter((price) => (quantities[price.id] ?? 0) > 0),
    [prices, quantities],
  );
  const itemRows = selectedPrices.flatMap((price) => {
    const usesGuestBreakdown =
      hasGuestBreakdown &&
      price.unit === "per_person" &&
      Object.prototype.hasOwnProperty.call(audienceGuests, price.audience);
    const quantity = usesGuestBreakdown
      ? audienceGuests[price.audience]
      : quantities[price.id] ?? 0;
    if (!quantity) return [];
    const multiplier =
      price.unit === "per_night" || price.unit === "per_day" ? nights : 1;
    const unitPrice = Number(price.price);
    return [{
      price_id: price.id,
      label: `${price.label} (${price.audience})`,
      quantity,
      unit_price: unitPrice,
      amount: unitPrice * quantity * multiplier,
    }];
  });
  const subtotal = itemRows.reduce((sum, item) => sum + item.amount, 0);
  const offer = offers
    .filter((item) => {
      if (!date || date < item.starts_on || date > item.ends_on) return false;
      if (!item.weekend_only) return true;
      const weekday = new Date(`${date}T12:00:00`).getDay();
      return weekday === 0 || weekday === 5 || weekday === 6;
    })
    .sort((a, b) => Number(b.percent_off) - Number(a.percent_off))[0];
  const discount = offer
    ? Math.round(subtotal * Number(offer.percent_off)) / 100
    : 0;
  const total = subtotal - discount;

  const changeQuantity = (price: ListingPrice, change: number) => {
    setQuantities((current) => {
      const next = { ...current };
      if (price.kind === "room" && change > 0) {
        prices
          .filter((item) => item.kind === "room")
          .forEach((item) => {
            next[item.id] = 0;
          });
      }
      const maximum =
        price.available_units == null
          ? 99
          : Math.max(0, Number(price.available_units));
      next[price.id] = Math.max(
        0,
        Math.min(maximum, (current[price.id] ?? 0) + change),
      );
      return next;
    });
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!listing || !userId) {
      setError("Sign in to request this booking.");
      return;
    }
    if (!date || !time || (isStay && (!endDate || endDate <= date))) {
      setError("Choose a valid visit date, time and checkout date.");
      return;
    }
    if (guests < 1) {
      setError("Choose at least one guest.");
      return;
    }
    const scheduleError = scheduleIssue(listing, date, time);
    if (scheduleError) {
      setError(scheduleError);
      return;
    }
    if (isStay && !selectedPrices.some((price) => price.kind === "room")) {
      setError("Choose an accommodation option before requesting a stay.");
      return;
    }
    if (
      isStay &&
      selectedPrices.some(
        (price) =>
          price.kind === "room" &&
          Number(price.max_guests ?? 1) * (quantities[price.id] ?? 0) < guests,
      )
    ) {
      setError("Choose enough rooms for your group.");
      return;
    }
    if (
      !itemRows.length &&
      !listing.entrance_fee_free
    ) {
      setError("Choose at least one available booking option.");
      return;
    }
    if (
      ["guide", "activity"].includes(listing.category) &&
      pickup &&
      !pickupLocation.trim()
    ) {
      setError("Enter the pickup location for this activity.");
      return;
    }

    setSubmitting(true);
    const supabase = getSupabase();
    try {
      const { data: availability, error: availabilityError } =
        await supabase.rpc("get_availability", {
          p_listing: listing.id,
          p_start: date,
          p_end: isStay ? endDate : date,
        });
      if (availabilityError) throw availabilityError;
      if (typeof availability === "number" && availability < 1) {
        throw new Error("This place is fully booked for those dates.");
      }
      for (const price of selectedPrices.filter((item) => item.kind === "room")) {
        const { data: roomAvailability, error: roomError } = await supabase.rpc(
          "get_price_availability",
          {
            p_price: price.id,
            p_start: date,
            p_end: endDate,
          },
        );
        if (roomError) throw roomError;
        if (
          typeof roomAvailability === "number" &&
          roomAvailability < (quantities[price.id] ?? 0)
        ) {
          throw new Error(
            `${price.label} has only ${roomAvailability} room(s) available for these dates.`,
          );
        }
      }

      const isActivity = ["guide", "activity"].includes(listing.category);
      const bookingResult = await supabase
        .from("bookings")
        .insert({
          user_id: userId,
          listing_id: listing.id,
          status: "pending",
          guests,
          adults,
          children,
          local_adults: hasGuestBreakdown ? localAdults : 0,
          local_children: hasGuestBreakdown ? localChildren : 0,
          foreign_adults: hasGuestBreakdown ? foreignAdults : 0,
          foreign_children: hasGuestBreakdown ? foreignChildren : 0,
          start_date: date,
          end_date: isStay ? endDate : date,
          nights,
          start_time: `${time}:00`,
          contact_email: email || null,
          contact_phone: phone.trim() || null,
          note: note.trim() || null,
          meeting_mode: isActivity
            ? pickup
              ? "pickup"
              : listing.meeting_point
                ? "meet"
                : "self"
            : null,
          pickup_location: isActivity && pickup ? pickupLocation.trim() : null,
          meeting_point: isActivity ? listing.meeting_point ?? null : null,
          pickup_time: isActivity ? `${time}:00` : null,
          urgent: new Date(`${date}T${time}:00`).getTime() - Date.now() <= 12 * 60 * 60 * 1000,
          subtotal,
          discount,
          total,
        })
        .select("id")
        .single();
      if (bookingResult.error) throw bookingResult.error;

      if (itemRows.length) {
        const { error: itemsError } = await supabase.from("booking_items").insert(
          itemRows.map((item) => ({ ...item, booking_id: bookingResult.data.id })),
        );
        if (itemsError) {
          const rollback = await supabase
            .from("bookings")
            .delete()
            .eq("id", bookingResult.data.id);
          if (rollback.error) {
            throw new Error(
              `The request was created (${bookingResult.data.id}), but its options could not be saved. ${itemsError.message} Please contact support.`,
            );
          }
          throw itemsError;
        }
      }
      setBookingId(bookingResult.data.id);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "We couldn't submit this booking request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-width form-page">
        <div className="empty-state" aria-live="polite">
          Preparing your booking…
        </div>
      </div>
    );
  }
  if (error && !listing) {
    return (
      <div className="page-width form-page">
        <div className="message-card message-error" role="alert">
          {error}
        </div>
        <p style={{ marginTop: 10 }}>
          <Link className="text-link" href="/explore">
            Back to explore
          </Link>
        </p>
      </div>
    );
  }
  if (bookingId && listing) {
    return (
      <div className="page-width form-page">
        <div className="form-card" style={{ maxWidth: 680, marginInline: "auto" }}>
          <span className="eyebrow">Request received</span>
          <h1>Your trip is taking shape.</h1>
          <p className="form-intro">
            {selectedPrices.some((price) => price.kind === "facility")
              ? <>Your facility booking request for <strong>{listing.title}</strong> is pending host approval. You can follow its status in My trips.</>
              : <>Your request for <strong>{listing.title}</strong> has been sent to the host. You can follow its status in My trips.</>}
          </p>
          <p className="form-intro">
            Booking reference: <strong>{bookingId}</strong>
          </p>
          <Link className="button" href="/my-trips">
            Go to my trips
          </Link>
        </div>
      </div>
    );
  }
  if (!listing) return null;

  const photo =
    imageUrl(listing.photos?.[0]) ??
    categoryPhotos[
      listing.category === "attraction" ? "hotel" : listing.category
    ] ??
    categoryPhotos.hotel;
  const fixedDate = (
    listing.event_date ??
    (listing.schedule_type === "tour" ||
    listing.schedule_type === "one_time" ||
    listing.category === "event"
      ? listing.starts_on
      : null)
  )?.slice(0, 10);
  const minDate =
    listing.schedule_type === "range" && listing.starts_on
      ? listing.starts_on.slice(0, 10)
      : fixedDate || localDate(new Date());
  const roomCapacity = selectedPrices
    .filter((price) => price.kind === "room")
    .reduce(
      (sum, price) =>
        sum +
        Number(price.max_guests ?? 1) * (quantities[price.id] ?? 0),
      0,
    );
  const guestsMax = roomCapacity > 0 ? Math.max(roomCapacity, guests) : 30;
  const guestFields = [
    { id: "local-adults", label: "Local adults", value: localAdults, setValue: setLocalAdults },
    { id: "local-children", label: "Local children", value: localChildren, setValue: setLocalChildren },
    { id: "foreign-adults", label: "Foreign adults", value: foreignAdults, setValue: setForeignAdults },
    { id: "foreign-children", label: "Foreign children", value: foreignChildren, setValue: setForeignChildren },
  ];

  return (
    <div className="page-width form-page">
      <div className="page-intro" style={{ paddingTop: 0 }}>
        <span className="eyebrow">Booking request</span>
        <h1>Plan your visit</h1>
        <p>Choose your options and send a request to the host.</p>
      </div>
      <form className="form-layout" onSubmit={submit}>
        <div className="form-card">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "110px 1fr",
              alignItems: "center",
              gap: 9,
              marginBottom: 14,
            }}
          >
            <img
              alt={listing.title}
              src={photo}
              style={{ width: 110, height: 85, borderRadius: 12, objectFit: "cover" }}
            />
            <div>
              <span className="eyebrow">{categoryName(listing.category)}</span>
              <h2 style={{ margin: "0 0 3px", fontSize: 11 }}>{listing.title}</h2>
              <span style={{ color: "var(--muted)", fontSize: 10 }}>
                {listing.location_name || listing.region}
                {listing.country ? `, ${listing.country}` : ""}
              </span>
            </div>
          </div>

          <section className="panel" style={{ marginBottom: 11 }}>
            <h2>Choose options</h2>
            {prices.length ? (
              prices.map((price) => {
                const quantity = quantities[price.id] ?? 0;
                const selected = quantity > 0;
                const usesGuestBreakdown =
                  hasGuestBreakdown &&
                  price.unit === "per_person" &&
                  Object.prototype.hasOwnProperty.call(
                    audienceGuests,
                    price.audience,
                  );
                return (
                  <div className="option-row" key={price.id}>
                    <div>
                      <strong>{price.label}</strong>
                      <small>
                        {money(price.price)} · {price.unit.replaceAll("_", " ")}
                        {price.max_guests
                          ? ` · up to ${price.max_guests} guests`
                          : ""}
                      </small>
                    </div>
                    {usesGuestBreakdown ? (
                      <label className="form-check">
                        <input
                          checked={selected}
                          disabled={audienceGuests[price.audience] === 0}
                          onChange={() => changeQuantity(price, selected ? -1 : 1)}
                          type="checkbox"
                        />
                        <span>Add</span>
                      </label>
                    ) : (
                      <div className="quantity-control">
                        <button
                          aria-label={`Remove one ${price.label}`}
                          disabled={!quantity}
                          onClick={() => changeQuantity(price, -1)}
                          type="button"
                        >
                          −
                        </button>
                        <strong>{quantity}</strong>
                        <button
                          aria-label={`Add one ${price.label}`}
                          disabled={
                            quantity >=
                            (price.available_units == null
                              ? 99
                              : Number(price.available_units))
                          }
                          onClick={() => changeQuantity(price, 1)}
                          type="button"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            ) : listing.entrance_fee_free ? (
              <p>This place has free admission. Continue to request your visit.</p>
            ) : (
              <p>No booking options are currently available.</p>
            )}
          </section>

          <div className="form-stack">
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="visit-date">Visit date</label>
                <input
                  id="visit-date"
                  max={
                    listing.schedule_type === "range"
                      ? listing.ends_on ?? undefined
                      : undefined
                  }
                  min={minDate}
                  onChange={(event) => {
                    setDate(event.target.value);
                    if (endDate <= event.target.value) {
                      setEndDate(dateOffset(event.target.value, 1));
                    }
                  }}
                  readOnly={!!fixedDate}
                  required
                  type="date"
                  value={date}
                />
              </div>
              {isStay && (
                <div className="form-field">
                  <label htmlFor="checkout-date">Checkout date</label>
                  <input
                    id="checkout-date"
                    min={date ? dateOffset(date, 1) : undefined}
                    onChange={(event) => setEndDate(event.target.value)}
                    required
                    type="date"
                    value={endDate}
                  />
                </div>
              )}
            </div>
            <div className="form-grid">
            <div className="form-field">
              <label htmlFor="visit-time">Arrival time</label>
              <input
                id="visit-time"
                onChange={(event) => setTime(event.target.value)}
                required
                type="time"
                value={time}
              />
            </div>
            {hasGuestBreakdown ? (
              <>
                {guestFields.map(({ id, label, value, setValue }) => (
                  <div className="form-field" key={id}>
                    <label htmlFor={id}>{label}</label>
                    <input
                      id={id}
                      max={guestsMax}
                      min={0}
                      onChange={(event) =>
                        setValue(Math.max(0, Number(event.target.value)))
                      }
                      required
                      type="number"
                      value={value}
                    />
                  </div>
                ))}
              </>
            ) : (
              <div className="form-field">
                <label htmlFor="guest-count">Guests</label>
                <input
                  id="guest-count"
                  max={guestsMax}
                  min={1}
                  onChange={(event) =>
                    setGuestCount(Math.max(1, Number(event.target.value)))
                  }
                  required
                  type="number"
                  value={guestCount}
                />
              </div>
            )}
            </div>
            {["guide", "activity"].includes(listing.category) && (
              <section className="panel">
                <h2>Meeting and pickup</h2>
                {listing.meeting_point && (
                  <p style={{ marginBottom: 7 }}>
                    Meeting point: {listing.meeting_point}
                  </p>
                )}
                {listing.pickup_from_guest_location && (
                  <>
                    <label className="form-check">
                      <input
                        checked={pickup}
                        onChange={(event) => setPickup(event.target.checked)}
                        type="checkbox"
                      />
                      <span>Request host pickup from my location</span>
                    </label>
                    {pickup && (
                      <div className="form-field" style={{ marginTop: 7 }}>
                        <label htmlFor="pickup-location">Pickup location</label>
                        <input
                          id="pickup-location"
                          onChange={(event) =>
                            setPickupLocation(event.target.value)
                          }
                          required
                          value={pickupLocation}
                        />
                      </div>
                    )}
                  </>
                )}
              </section>
            )}
            <div className="form-field">
              <label htmlFor="contact-phone">Contact phone (optional)</label>
              <input
                autoComplete="tel"
                id="contact-phone"
                onChange={(event) => setPhone(event.target.value)}
                type="tel"
                value={phone}
              />
            </div>
            <div className="form-field">
              <label htmlFor="booking-note">Note for the host (optional)</label>
              <textarea
                id="booking-note"
                onChange={(event) => setNote(event.target.value)}
                placeholder="Share any details that will help your host."
                value={note}
              />
            </div>
            {error && (
              <div className="message-card message-error" role="alert">
                {error}
              </div>
            )}
            <button className="button" disabled={submitting} type="submit">
              {submitting ? "Sending request…" : "Send booking request"}
            </button>
          </div>
        </div>
        <aside className="form-side">
          <h2>Booking summary</h2>
          <p>
            {selectedPrices.length
              ? `${selectedPrices.length} option${selectedPrices.length === 1 ? "" : "s"} selected`
              : "Choose the options you need"}
          </p>
          <div style={{ borderTop: "1px solid rgb(255 255 255 / 25%)", paddingTop: 10 }}>
            {offer && discount > 0 && (
              <div className="price-row" style={{ marginBottom: 5 }}>
                <span style={{ color: "rgb(255 255 255 / 78%)" }}>{offer.title}</span>
                <strong>−{money(discount)}</strong>
              </div>
            )}
            <div className="price-row">
              <span style={{ color: "rgb(255 255 255 / 78%)" }}>
                {isStay ? `${nights} night${nights === 1 ? "" : "s"}` : "Estimated total"}
              </span>
              <strong>{money(total)}</strong>
            </div>
          </div>
          <p style={{ marginTop: 12 }}>
            Your request will be sent to the host. Payment is handled after the
            host responds.
          </p>
        </aside>
      </form>
    </div>
  );
}
