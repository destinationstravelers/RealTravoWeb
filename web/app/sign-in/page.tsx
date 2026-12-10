"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { getSupabase } from "../../lib/supabase";

export default function SignInPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [country, setCountry] = useState("");
  const [gender, setGender] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const destination = () => {
    const requested = new URLSearchParams(window.location.search).get("next");
    return requested?.startsWith("/") && !requested.startsWith("//")
      ? requested
      : "/my-trips";
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!acceptedTerms) {
      setError("Please agree to the Terms & Privacy to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = getSupabase();
      const result =
        mode === "sign-in"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: {
                data: {
                  first_name: firstName.trim(),
                  last_name: lastName.trim(),
                  country,
                  gender,
                  date_of_birth: dateOfBirth,
                },
              },
            });

      if (result.error) {
        setError(result.error.message);
        return;
      }
      if (mode === "sign-up" && !result.data.session) {
        setMessage("Check your email to confirm your new account, then sign in.");
        setMode("sign-in");
        return;
      }
      const { data: pendingLegal, error: legalError } = await supabase.rpc(
        "pending_legal",
      );
      if (legalError) {
        setError(legalError.message);
        return;
      }
      if (pendingLegal?.length) {
        router.push(
          `/consent?next=${encodeURIComponent(destination())}`,
        );
        return;
      }
      router.push(destination());
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const signInWithGoogle = async () => {
    setError("");
    setMessage("");
    if (!acceptedTerms) {
      setError("Please agree to the Terms & Privacy to continue.");
      return;
    }

    setSubmitting(true);
    try {
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", destination());
      const { error: oauthError } = await getSupabase().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback.toString() },
      });
      if (oauthError) throw oauthError;
    } catch (oauthError) {
      setError(
        oauthError instanceof Error ? oauthError.message : "Google sign-in failed.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="page-width form-page">
      <div className="form-layout">
        <section className="form-card">
          <span className="eyebrow">
            {mode === "sign-in" ? "Welcome back" : "Your next trip starts here"}
          </span>
          <h1>{mode === "sign-in" ? "Sign in to RealTravo" : "Create your account"}</h1>
          <p className="form-intro">
            {mode === "sign-in"
              ? "Sign in to request bookings and keep track of your trips."
              : "Join RealTravo to save your plans and request bookings."}
          </p>
          <form className="form-stack" onSubmit={submit}>
            {mode === "sign-up" && (
              <>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="first-name">First name</label>
                    <input
                      autoComplete="given-name"
                      id="first-name"
                      onChange={(event) => setFirstName(event.target.value)}
                      required
                      value={firstName}
                    />
                  </div>
                  <div className="form-field">
                    <label htmlFor="last-name">Last name</label>
                    <input
                      autoComplete="family-name"
                      id="last-name"
                      onChange={(event) => setLastName(event.target.value)}
                      required
                      value={lastName}
                    />
                  </div>
                </div>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="country">Country</label>
                    <select
                      id="country"
                      onChange={(event) => setCountry(event.target.value)}
                      required
                      value={country}
                    >
                      <option value="">Select your country</option>
                      {["Tanzania", "Kenya", "Uganda", "Rwanda", "Zanzibar", "Other"].map(
                        (item) => (
                          <option key={item}>{item}</option>
                        ),
                      )}
                    </select>
                  </div>
                  <div className="form-field">
                    <label htmlFor="gender">Gender</label>
                    <select
                      id="gender"
                      onChange={(event) => setGender(event.target.value)}
                      required
                      value={gender}
                    >
                      <option value="">Select</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="other">Other</option>
                      <option value="prefer_not_to_say">Prefer not to say</option>
                    </select>
                  </div>
                </div>
                <div className="form-field">
                  <label htmlFor="date-of-birth">Date of birth</label>
                  <input
                    autoComplete="bday"
                    id="date-of-birth"
                    max={new Date().toISOString().slice(0, 10)}
                    onChange={(event) => setDateOfBirth(event.target.value)}
                    required
                    type="date"
                    value={dateOfBirth}
                  />
                </div>
              </>
            )}
            <div className="form-field">
              <label htmlFor="email">Email address</label>
              <input
                autoComplete="email"
                id="email"
                onChange={(event) => setEmail(event.target.value)}
                required
                type="email"
                value={email}
              />
            </div>
            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                id="password"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                required
                type="password"
                value={password}
              />
            </div>
            <label className="form-check">
              <input
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                type="checkbox"
              />
              <span>
                I agree to the RealTravo{" "}
                <Link className="text-link" href="/legal">
                  Terms &amp; Privacy
                </Link>
                .
              </span>
            </label>
            {error && (
              <div className="message-card message-error" role="alert">
                {error}
              </div>
            )}
            {message && (
              <div className="message-card" role="status">
                {message}
              </div>
            )}
            <button className="button" disabled={submitting} type="submit">
              {submitting
                ? "Please wait…"
                : mode === "sign-in"
                  ? "Sign in"
                  : "Create account"}
            </button>
            <div className="social-divider" aria-hidden="true">
              <span />
              or
              <span />
            </div>
            <button
              className="google-button"
              disabled={submitting}
              onClick={signInWithGoogle}
              type="button"
            >
              <span aria-hidden="true" className="google-mark">G</span>
              {submitting ? "Please wait…" : "Continue with Google"}
            </button>
          </form>
          <p style={{ marginTop: 22, marginBottom: 0, color: "var(--muted)" }}>
            {mode === "sign-in" ? "New to RealTravo?" : "Already have an account?"}{" "}
            <button
              className="text-link"
              onClick={() =>
                setMode((current) =>
                  current === "sign-in" ? "sign-up" : "sign-in",
                )
              }
              style={{ border: 0, background: "transparent" }}
              type="button"
            >
              {mode === "sign-in" ? "Create an account" : "Sign in"}
            </button>
          </p>
        </section>
        <aside className="form-side">
          <h2>Travel, thoughtfully.</h2>
          <p>
            Find places to stay and things to do, then keep your booking
            requests and trip details together.
          </p>
          <ul>
            <li>Explore stays and local experiences</li>
            <li>Send booking requests securely</li>
            <li>Keep an eye on upcoming trips</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
