"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "../../../lib/supabase";

function safeDestination(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//")
    ? value
    : "/my-trips";
}

export default function AuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const finishSignIn = async () => {
      try {
        const supabase = getSupabase();
        const { data } = await supabase.auth.getSession();
        if (!data.session) {
          throw new Error("Google sign-in did not return an active session.");
        }

        const { data: pendingLegal, error: legalError } = await supabase.rpc(
          "pending_legal",
        );
        if (legalError) throw legalError;
        if (!active) return;

        const destination = safeDestination(
          new URLSearchParams(window.location.search).get("next"),
        );
        router.replace(
          pendingLegal?.length
            ? `/consent?next=${encodeURIComponent(destination)}`
            : destination,
        );
      } catch (callbackError) {
        if (!active) return;
        setError(
          callbackError instanceof Error
            ? callbackError.message
            : "Google sign-in could not be completed.",
        );
      }
    };

    void finishSignIn();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <div className="page-width form-page">
      <section className="form-card" style={{ maxWidth: 560, marginInline: "auto" }}>
        <span className="eyebrow">Google sign-in</span>
        <h1>{error ? "Sign-in could not be completed" : "Finishing sign-in…"}</h1>
        {error ? (
          <>
            <p className="form-intro">{error}</p>
            <Link className="button" href="/sign-in">
              Return to sign in
            </Link>
          </>
        ) : (
          <div className="empty-state" aria-live="polite">
            Please wait while we finish setting up your account.
          </div>
        )}
      </section>
    </div>
  );
}
