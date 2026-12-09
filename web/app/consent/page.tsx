"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getSupabase } from "../../lib/supabase";

type PendingDocument = {
  kind: string;
  title: string;
};

export default function ConsentPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<PendingDocument[]>([]);
  const [accepted, setAccepted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const load = async () => {
      const supabase = getSupabase();
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) {
        router.replace(
          `/sign-in?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
        );
        return;
      }
      const { data, error: legalError } = await supabase.rpc("pending_legal");
      if (!active) return;
      if (legalError) setError(legalError.message);
      else setDocuments((data ?? []) as PendingDocument[]);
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
  }, [router]);

  const accept = async () => {
    setSubmitting(true);
    setError("");
    const { error: acceptError } = await getSupabase().rpc("accept_legal");
    setSubmitting(false);
    if (acceptError) {
      setError(acceptError.message);
      return;
    }
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(
      next?.startsWith("/") && !next.startsWith("//") ? next : "/my-trips",
    );
  };

  return (
    <div className="page-width form-page">
      <section className="form-card" style={{ maxWidth: 720, marginInline: "auto" }}>
        <span className="eyebrow">One more step</span>
        <h1>Review the latest terms</h1>
        <p className="form-intro">
          Please review the updated RealTravo documents to continue.
        </p>
        {loading ? (
          <div className="empty-state" aria-live="polite">
            Loading documents…
          </div>
        ) : (
          <div className="form-stack">
            {documents.map((document) => (
              <Link
                className="panel"
                href={`/legal?kind=${encodeURIComponent(document.kind)}`}
                key={document.kind}
              >
                <strong>{document.title}</strong>
                <span className="text-link" style={{ float: "right" }}>
                  Review →
                </span>
              </Link>
            ))}
            {!documents.length && !error && (
              <div className="empty-state">No pending documents.</div>
            )}
            <label className="form-check">
              <input
                checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)}
                type="checkbox"
              />
              <span>I have read and agree to the documents listed above.</span>
            </label>
            {error && (
              <div className="message-card message-error" role="alert">
                {error}
              </div>
            )}
            <button
              className="button"
              disabled={!accepted || submitting || !documents.length}
              onClick={accept}
              type="button"
            >
              {submitting ? "Saving…" : "Agree and continue"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
