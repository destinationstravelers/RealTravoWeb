"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "../lib/supabase";

export default function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    const { error } = await getSupabase().auth.signOut();
    if (error) {
      setAuthError(error.message);
      return;
    }
    setAuthError("");
    setSignedIn(false);
  };

  return (
    <header className="site-header">
      <div className="page-width header-inner">
        <Link className="brand-lockup" href="/" aria-label="RealTravo home">
          <img src="/realtravo-logo.png" alt="RealTravo" />
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <Link href="/explore">Explore</Link>
          <a href="/#categories">Categories</a>
          <a href="/#featured">Featured places</a>
        </nav>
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
      </div>
      {authError && (
        <p className="header-error" role="alert">
          Could not sign out: {authError}
        </p>
      )}
    </header>
  );
}
