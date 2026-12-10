"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Pagination from "../../components/Pagination";
import { getSupabase } from "../../lib/supabase";

const PAGE_SIZE = 10;

type NotificationRow = {
  id: string;
  title: string;
  body: string | null;
  urgent: boolean;
  read: boolean;
  data: Record<string, unknown> | null;
  created_at: string;
};

function notificationHref(data: NotificationRow["data"]) {
  if (typeof data?.listing_id === "string") {
    return `/listing/${encodeURIComponent(data.listing_id)}`;
  }
  if (data?.inquiry_id) return "/messages";
  if (data?.booking_id) return "/my-trips";
  return null;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [unread, setUnread] = useState(0);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) {
        router.replace(
          `/sign-in?next=${encodeURIComponent("/notifications")}`,
        );
        return;
      }
      if (active) setUserId(user.id);
      const [listResult, unreadResult] = await Promise.all([
        supabase
          .from("notifications")
          .select("id,title,body,urgent,read,data,created_at", {
            count: "exact",
          })
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1),
        supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .eq("read", false),
      ]);
      if (!active) return;
      if (listResult.error) throw listResult.error;
      if (unreadResult.error) throw unreadResult.error;
      setRows((listResult.data ?? []) as NotificationRow[]);
      setUnread(unreadResult.count ?? 0);
      setTotal(listResult.count ?? 0);
      setLoading(false);
    };

    setLoading(true);
    setError("");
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
  }, [page, router]);

  const markAllRead = async () => {
    if (!userId || !unread) return;
    setUpdating(true);
    setError("");
    try {
      const { error: updateError } = await getSupabase()
        .from("notifications")
        .update({ read: true })
        .eq("user_id", userId)
        .eq("read", false);
      if (updateError) throw new Error(updateError.message);
      setRows((current) => current.map((row) => ({ ...row, read: true })));
      setUnread(0);
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : "Notifications could not be updated.",
      );
    } finally {
      setUpdating(false);
    }
  };

  const openNotification = async (row: NotificationRow) => {
    if (!row.read) {
      const { error: updateError } = await getSupabase()
        .from("notifications")
        .update({ read: true })
        .eq("id", row.id)
        .eq("user_id", userId);
      if (updateError) {
        setError(updateError.message);
        return;
      }
      setRows((current) =>
        current.map((item) =>
          item.id === row.id ? { ...item, read: true } : item,
        ),
      );
      setUnread((current) => Math.max(0, current - 1));
    }
    const href = notificationHref(row.data);
    if (href) router.push(href);
  };

  return (
    <div className="page-width content-section">
      <div className="page-intro notification-intro">
        <div>
          <span className="eyebrow">Stay up to date</span>
          <h1>Notifications</h1>
          <p>Booking updates, payment receipts, and trip reminders.</p>
        </div>
        {unread > 0 && (
          <button
            className="button button-secondary"
            disabled={updating}
            onClick={() => void markAllRead()}
            type="button"
          >
            {updating ? "Updating…" : "Mark all read"}
          </button>
        )}
      </div>
      {unread > 0 && <p className="notification-summary">{unread} unread</p>}
      {error && <div className="message-card message-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state" aria-live="polite">Loading notifications…</div>
      ) : rows.length ? (
        <>
          <div className="notification-list">
            {rows.map((row) => (
              <button
                className={`notification-card${row.read ? "" : " unread"}${row.urgent ? " urgent" : ""}`}
                key={row.id}
                onClick={() => void openNotification(row)}
                type="button"
              >
                <span aria-hidden="true" className="notification-icon">
                  <svg viewBox="0 0 24 24">
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
                  </svg>
                </span>
                <span className="notification-copy">
                  <strong>{row.title}</strong>
                  {row.body && <span>{row.body}</span>}
                  <time dateTime={row.created_at}>
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(row.created_at))}
                  </time>
                </span>
                {!row.read && <span aria-label="Unread" className="notification-dot" />}
              </button>
            ))}
          </div>
          <Pagination
            page={page}
            pageCount={Math.ceil(total / PAGE_SIZE)}
            onPageChange={setPage}
          />
        </>
      ) : (
        <div className="empty-state">
          You&apos;re all caught up. New booking and trip updates will appear here.{" "}
          <Link className="text-link" href="/explore">Explore places</Link>
        </div>
      )}
    </div>
  );
}
