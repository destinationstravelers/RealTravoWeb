"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { categories } from "../lib/categories";
import Icon from "./Icon";
import { getSupabase } from "../lib/supabase";

export default function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const isListingDetail = pathname.startsWith("/listing/");
  const [signedIn, setSignedIn] = useState(false);
  const [profileId, setProfileId] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [authError, setAuthError] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;
    const reportError = (error: unknown) => {
      if (!active) return;
      setAuthError(
        error instanceof Error ? error.message : "Authentication is unavailable.",
      );
    };

    try {
      const supabase = getSupabase();
      supabase.auth
        .getSession()
        .then(({ data, error }) => {
          if (error) throw error;
          if (active) {
            setSignedIn(!!data.session);
            setProfileId(data.session?.user.id ?? "");
          }
        })
        .catch(reportError);
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (active) {
          setSignedIn(!!session);
          setProfileId(session?.user.id ?? "");
          setAuthError("");
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } catch (error) {
      reportError(error);
    }

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    if (!profileId) {
      setUnreadCount(0);
      return;
    }

    let active = true;
    const supabase = getSupabase();
    const refresh = async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", profileId)
        .eq("read", false);
      if (error) throw error;
      if (active) setUnreadCount(count ?? 0);
    };
    void refresh().catch((error: unknown) => {
      if (active) {
        setAuthError(
          error instanceof Error
            ? error.message
            : "Notifications are unavailable.",
        );
      }
    });
    const channel = supabase
      .channel(`header-notifications-${profileId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${profileId}`,
        },
        () => {
          void refresh().catch((error: unknown) => {
            if (active) {
              setAuthError(
                error instanceof Error
                  ? error.message
                  : "Notifications are unavailable.",
              );
            }
          });
        },
      )
      .subscribe();
    const interval = window.setInterval(() => {
      void refresh().catch((error: unknown) => {
        if (active) {
          setAuthError(
            error instanceof Error
              ? error.message
              : "Notifications are unavailable.",
          );
        }
      });
    }, 60000);

    return () => {
      active = false;
      window.clearInterval(interval);
      void supabase.removeChannel(channel);
    };
  }, [profileId]);

  useEffect(() => {
    if (!drawerOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const signOut = async () => {
    try {
      const { error } = await getSupabase().auth.signOut();
      if (error) {
        setAuthError(error.message);
        return;
      }
      setAuthError("");
      setSignedIn(false);
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : "Authentication is unavailable.",
      );
    }
  };

  const goBack = () => {
    if (window.history.length > 1) router.back();
    else router.push("/explore");
  };

  return (
    <>
    <header className={`site-header${isListingDetail ? " detail-site-header" : ""}`}>
      <div className={`page-width header-inner${isListingDetail ? " detail-header-inner" : ""}`}>
        {isListingDetail ? (
          <>
            <button
              aria-label="Go back"
              className="detail-back-button"
              onClick={goBack}
              type="button"
            >
              <Icon name="chevron-left" />
            </button>
            <span aria-hidden="true" className="detail-header-spacer" />
            <div className="header-utilities">
              <Link
                aria-label={
                  unreadCount
                    ? `Notifications, ${unreadCount} unread`
                    : "Notifications"
                }
                className="header-icon-link"
                href="/notifications"
              >
                <Icon name="bell" />
                {unreadCount > 0 && (
                  <span className="notification-badge">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Link>
            </div>
          </>
        ) : (
          <>
        <button
          aria-controls="site-drawer"
          aria-expanded={drawerOpen}
          aria-label={drawerOpen ? "Close menu" : "Open menu"}
          className="drawer-toggle"
          onClick={() => setDrawerOpen((open) => !open)}
          type="button"
        >
          <span />
          <span />
          <span />
        </button>
        <Link className="brand-lockup" href="/" aria-label="RealTravo home">
          <img src="/realtravo-logo.png" alt="RealTravo" />
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/explore">Explore</Link>
          <Link href="/map">Map</Link>
          <a href="/#categories">Categories</a>
          <a href="/#featured">Featured places</a>
          <Link href="/become-a-host">Become a host</Link>
        </nav>
        <div className="header-utilities">
          <Link
            aria-label={
              unreadCount
                ? `Notifications, ${unreadCount} unread`
                : "Notifications"
            }
            className="header-icon-link"
            href="/notifications"
          >
            <Icon name="bell" />
            {unreadCount > 0 && (
              <span className="notification-badge">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>
          <Link
            aria-label="Profile"
            className="header-icon-link"
            href={signedIn ? "/profile" : "/sign-in?next=%2Fprofile"}
          >
            <Icon name="user" />
          </Link>
        </div>
        <div className="header-actions">
          {signedIn ? (
            <>
              <Link className="header-link" href="/my-trips">
                My trips
              </Link>
              <button
                className="button button-secondary"
                onClick={signOut}
                type="button"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="header-link" href="/sign-in">
                Sign in
              </Link>
              <Link className="button" href="/sign-in">
                Join RealTravo
              </Link>
            </>
          )}
        </div>
          </>
        )}
      </div>
      {authError && (
        <p className="header-error" role="alert">
          Authentication unavailable: {authError}
        </p>
      )}
    </header>
    {drawerOpen && (
      <div className="drawer-layer">
        <button
          aria-label="Close navigation menu"
          className="drawer-backdrop"
          onClick={() => setDrawerOpen(false)}
          type="button"
        />
        <aside
          aria-labelledby="drawer-title"
          aria-modal="true"
          className="site-drawer"
          id="site-drawer"
          role="dialog"
        >
          <div className="drawer-heading">
            <h2 id="drawer-title">Explore RealTravo</h2>
            <button
              aria-label="Close navigation menu"
              className="drawer-close"
              onClick={() => setDrawerOpen(false)}
              type="button"
            >
              ×
            </button>
          </div>
          <nav aria-label="Navigation drawer">
            <p className="drawer-group-title">Explore</p>
            <Link href="/" onClick={() => setDrawerOpen(false)}>Home</Link>
            <Link href="/explore" onClick={() => setDrawerOpen(false)}>All places</Link>
            <Link href="/map" onClick={() => setDrawerOpen(false)}>Map</Link>
            <Link href="/#categories" onClick={() => setDrawerOpen(false)}>Categories</Link>
            <Link href="/#featured" onClick={() => setDrawerOpen(false)}>Featured places</Link>
            <p className="drawer-group-title">Browse by category</p>
            {categories.map((category) => (
              <Link
                href={`/explore?category=${category.key}`}
                key={category.key}
                onClick={() => setDrawerOpen(false)}
              >
                {category.label}
              </Link>
            ))}
            <p className="drawer-group-title">Your account</p>
            <Link href="/saved" onClick={() => setDrawerOpen(false)}>Saved places</Link>
            <Link href="/my-trips" onClick={() => setDrawerOpen(false)}>Bookings &amp; trips</Link>
            <Link href="/messages" onClick={() => setDrawerOpen(false)}>Messages</Link>
            <Link href="/notifications" onClick={() => setDrawerOpen(false)}>Notifications</Link>
            <Link href="/profile" onClick={() => setDrawerOpen(false)}>Profile</Link>
            {signedIn ? (
              <>
                <button
                  className="drawer-signout"
                  onClick={() => {
                    setDrawerOpen(false);
                    void signOut();
                  }}
                  type="button"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link href="/sign-in" onClick={() => setDrawerOpen(false)}>Sign in or join</Link>
            )}
            <p className="drawer-group-title">Hosting</p>
            <Link href="/become-a-host" onClick={() => setDrawerOpen(false)}>Become a host</Link>
            <Link href="/host" onClick={() => setDrawerOpen(false)}>Host dashboard</Link>
            <Link href="/host#listings" onClick={() => setDrawerOpen(false)}>My listings</Link>
            <Link href="/host#sales" onClick={() => setDrawerOpen(false)}>Sales &amp; earnings</Link>
            <Link href="/host#inquiries" onClick={() => setDrawerOpen(false)}>Guest messages</Link>
            <Link href="/legal?kind=terms" onClick={() => setDrawerOpen(false)}>Terms &amp; conditions</Link>
            <Link href="/legal?kind=privacy" onClick={() => setDrawerOpen(false)}>Privacy policy</Link>
          </nav>
        </aside>
      </div>
    )}
    </>
  );
}
