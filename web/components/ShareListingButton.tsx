"use client";

import { useState } from "react";
import Icon from "./Icon";

export default function ShareListingButton({
  listingId,
  listingTitle,
  showLabel = false,
}: {
  listingId: string;
  listingTitle: string;
  showLabel?: boolean;
}) {
  const [status, setStatus] = useState("");

  const share = async () => {
    const url = `${window.location.origin}/listing/${encodeURIComponent(listingId)}`;
    setStatus("");
    try {
      if (navigator.share) {
        await navigator.share({ title: listingTitle, url });
        return;
      }
      if (!navigator.clipboard?.writeText) {
        setStatus(`Copy this link: ${url}`);
        return;
      }
      await navigator.clipboard.writeText(url);
      setStatus("Link copied.");
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError") return;
      setStatus(
        shareError instanceof Error
          ? shareError.message
          : "Could not share this listing.",
      );
    }
  };

  return (
    <span className="listing-action-wrap">
      <button
        aria-label={`Share ${listingTitle}`}
        className="listing-action"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void share();
        }}
        type="button"
      >
        <Icon name="share" />
        {showLabel && <span>Share</span>}
      </button>
      {status && <span className="listing-action-error" role="status">{status}</span>}
    </span>
  );
}
