"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "../../lib/supabase";

type GuestInquiry = {
  id: string;
  listing_id: string;
  kind: string;
  visit_date: string;
  visit_time: string;
  guests: number;
  urgent: boolean;
  note: string | null;
  status: string;
  created_at: string;
  listings:
    | { title: string }
    | { title: string }[]
    | null;
};

export default function MessagesPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<GuestInquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) {
        router.replace(`/sign-in?next=${encodeURIComponent("/messages")}`);
        return;
      }
      const { data, error: queryError } = await supabase
        .from("inquiries")
        .select("id,listing_id,kind,visit_date,visit_time,guests,urgent,note,status,created_at,listings(title)")
        .eq("guest_id", user.id)
        .order("created_at", { ascending: false });
      if (!active) return;
      if (queryError) setError(queryError.message);
      else setMessages((data ?? []) as GuestInquiry[]);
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

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Host conversations</span>
        <h1>Messages</h1>
        <p>Check the status of questions you have sent to hosts.</p>
      </div>
      {loading ? (
        <div className="empty-state" aria-live="polite">Loading your messages…</div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load your messages. {error}
        </div>
      ) : messages.length ? (
        <div className="trip-list">
          {messages.map((message) => {
            const listing = Array.isArray(message.listings)
              ? message.listings[0]
              : message.listings;
            return (
              <article className="trip-card" key={message.id}>
                <div>
                  <h2>{listing?.title || "RealTravo listing"}</h2>
                  <p>
                    {message.kind.replaceAll("_", " ")} · {message.visit_date} ·{" "}
                    {message.visit_time.slice(0, 5)} · {message.guests} guests
                    {message.urgent ? " · Urgent" : ""}
                  </p>
                  {message.note && <p className="host-inquiry-note">{message.note}</p>}
                  <Link className="text-link" href={`/listing/${encodeURIComponent(message.listing_id)}`}>
                    View listing
                  </Link>
                </div>
                <span className="status-pill">{message.status}</span>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-state">
          You haven&apos;t messaged a host yet.{" "}
          <Link className="text-link" href="/explore">Explore places</Link>
        </div>
      )}
    </div>
  );
}
