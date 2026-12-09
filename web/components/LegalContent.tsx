"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "../lib/supabase";

type LegalDocument = {
  kind: string;
  title: string;
  content: string | null;
  url: string | null;
  version: number;
  updated_at: string;
  published: boolean;
};

export default function LegalContent({ kind }: { kind: string }) {
  const [documents, setDocuments] = useState<LegalDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getSupabase()
      .from("legal_documents")
      .select("*")
      .eq("kind", kind)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError(queryError.message);
        else setDocuments(data?.published ? [data as LegalDocument] : []);
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind]);

  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">RealTravo</span>
        <h1>{kind === "privacy" ? "Privacy policy" : "Terms & conditions"}</h1>
      </div>
      {loading ? (
        <div className="empty-state" aria-live="polite">
          Loading document…
        </div>
      ) : error ? (
        <div className="message-card message-error" role="alert">
          We couldn&apos;t load this document. {error}
        </div>
      ) : documents.length ? (
        documents.map((document) => {
          let safeUrl: string | null = null;
          if (document.url) {
            try {
              const parsed = new URL(document.url);
              if (parsed.protocol === "https:" || parsed.protocol === "http:") {
                safeUrl = parsed.toString();
              }
            } catch {
              safeUrl = null;
            }
          }
          return (
            <article className="panel" key={document.kind}>
              <h2>{document.title}</h2>
              {document.content && <p>{document.content}</p>}
              <small style={{ display: "block", marginTop: 18, color: "var(--muted)" }}>
                Version {document.version} · updated{" "}
                {new Date(document.updated_at).toLocaleDateString()}
              </small>
              {safeUrl && (
                <a
                  className="text-link"
                  href={safeUrl}
                  rel="noreferrer"
                  style={{ display: "inline-block", marginTop: 12 }}
                  target="_blank"
                >
                  Open full document
                </a>
              )}
            </article>
          );
        })
      ) : (
        <div className="empty-state">
          This document has not been published yet.
        </div>
      )}
    </div>
  );
}
