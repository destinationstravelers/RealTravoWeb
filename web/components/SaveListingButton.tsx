"use client";

import { useState } from "react";
import { useWishlist } from "./WishlistProvider";
import Icon from "./Icon";

export default function SaveListingButton({
  listingId,
  listingTitle,
  showLabel = false,
}: {
  listingId: string;
  listingTitle: string;
  showLabel?: boolean;
}) {
  const { ids, error: wishlistError, toggle } = useWishlist();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const saved = ids.includes(listingId);
  const message = error || wishlistError;

  const onClick = async () => {
    setError("");
    setSaving(true);
    try {
      await toggle(listingId);
    } catch (toggleError) {
      setError(
        toggleError instanceof Error
          ? toggleError.message
          : "Could not update saved places.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <span className="listing-action-wrap">
      <button
        aria-label={saved ? `Remove ${listingTitle} from saved places` : `Save ${listingTitle}`}
        aria-pressed={saved}
        className={`listing-action${saved ? " is-saved" : ""}`}
        disabled={saving}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          void onClick();
        }}
        type="button"
      >
        <Icon
          aria-hidden="true"
          className={saving ? "icon-saving" : ""}
          filled={saved}
          name="heart"
        />
        {saving && <span className="visually-hidden">Saving</span>}
        {showLabel && <span>{saved ? "Saved" : "Save"}</span>}
      </button>
      {message && <span className="listing-action-error" role="status">{message}</span>}
    </span>
  );
}
