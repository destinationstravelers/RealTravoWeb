"use client";

import { useState } from "react";

type Props = {
  eventTitle: string;
  venueTitle: string;
  sharePath: string;
};

export default function ShareEventButton({
  eventTitle,
  venueTitle,
  sharePath,
}: Props) {
  const [message, setMessage] = useState("");

  const share = async () => {
    setMessage("");
    const url = new URL(sharePath, window.location.origin).toString();
    try {
      if (navigator.share) {
        await navigator.share({
          title: eventTitle,
          text: `${eventTitle} at ${venueTitle}`,
          url,
        });
        return;
      }
      if (!navigator.clipboard) {
        throw new Error("Sharing is not supported in this browser.");
      }
      await navigator.clipboard.writeText(url);
      setMessage("Event link copied.");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setMessage(
        error instanceof Error ? error.message : "Could not share this event.",
      );
    }
  };

  return (
    <div className="event-share">
      <button className="button button-secondary" onClick={share} type="button">
        Share event
      </button>
      {message && (
        <span aria-live="polite" role="status">
          {message}
        </span>
      )}
    </div>
  );
}
