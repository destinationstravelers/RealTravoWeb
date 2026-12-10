"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "../../components/Icon";
import { getSupabase } from "../../lib/supabase";

type ProfileData = {
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  country: string | null;
  phone: string | null;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const user = sessionData.session?.user;
      if (!user) {
        router.replace(`/sign-in?next=${encodeURIComponent("/profile")}`);
        return;
      }
      const { data, error: profileError } = await supabase
        .from("profiles")
        .select("first_name,last_name,avatar_url,country,phone")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!active) return;
      setProfile(data as ProfileData | null);
      setEmail(user.email ?? "");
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

  const signOut = async () => {
    setSigningOut(true);
    setError("");
    try {
      const { error: signOutError } = await getSupabase().auth.signOut();
      if (signOutError) throw new Error(signOutError.message);
      router.replace("/");
    } catch (signOutError) {
      setError(
        signOutError instanceof Error
          ? signOutError.message
          : "Could not sign out.",
      );
      setSigningOut(false);
    }
  };

  const name = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(" ");
  const initials = (name || email || "R").slice(0, 1).toUpperCase();

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Your account</span>
        <h1>Profile</h1>
        <p>Manage your RealTravo account and travel shortcuts.</p>
      </div>
      {error && <div className="message-card message-error" role="alert">{error}</div>}
      {loading ? (
        <div className="empty-state" aria-live="polite">Loading your profile…</div>
      ) : (
        <div className="profile-layout">
          <section className="panel profile-card">
            {profile?.avatar_url ? (
              <img alt="" className="profile-avatar" src={profile.avatar_url} />
            ) : (
              <span aria-hidden="true" className="profile-avatar profile-initial">
                {initials}
              </span>
            )}
            <div>
              <h2>{name || "Your RealTravo account"}</h2>
              <p>{email}</p>
              {profile?.country && <p>{profile.country}</p>}
            </div>
          </section>
          <nav aria-label="Account shortcuts" className="profile-shortcuts">
            <Link href="/saved"><Icon name="heart" />Saved places</Link>
            <Link href="/my-trips"><Icon name="trip" />Bookings &amp; trips</Link>
            <Link href="/messages"><Icon name="user" />Messages</Link>
            <Link href="/notifications"><Icon name="bell" />Notifications</Link>
            <Link href="/host"><Icon name="host" />Host dashboard</Link>
          </nav>
          <button
            className="button button-secondary profile-signout"
            disabled={signingOut}
            onClick={() => void signOut()}
            type="button"
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
