"use client";

import { useEffect, useRef, useState } from "react";
import { categoryName, money } from "../lib/categories";
import type { ListingCardData } from "../lib/types";

export default function ExploreMap({
  listings,
}: {
  listings: ListingCardData[];
}) {
  const mapElement = useRef<HTMLDivElement | null>(null);
  const mapInstance = useRef<import("leaflet").Map | null>(null);
  const markersLayer = useRef<import("leaflet").LayerGroup | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void import("leaflet")
      .then((L) => {
        if (!active || !mapElement.current) return;
        const map = L.map(mapElement.current, {
          scrollWheelZoom: false,
        }).setView([-3.5, 37], 5);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
          maxZoom: 19,
        }).addTo(map);
        mapInstance.current = map;
        markersLayer.current = L.layerGroup().addTo(map);
        leaflet.current = L;
        setReady(true);
      })
      .catch((mapError: unknown) => {
        if (active) {
          setError(
            mapError instanceof Error
              ? mapError.message
              : "The map could not be loaded.",
          );
        }
      });

    return () => {
      active = false;
      mapInstance.current?.remove();
      mapInstance.current = null;
      markersLayer.current = null;
      leaflet.current = null;
    };
  }, []);

  useEffect(() => {
    const L = leaflet.current;
    const layer = markersLayer.current;
    const map = mapInstance.current;
    if (!ready || !L || !layer || !map) return;

    layer.clearLayers();
    const mapped = listings.filter(
      (listing) =>
        Number.isFinite(listing.lat) &&
        Number.isFinite(listing.lng) &&
        listing.lat !== null &&
        listing.lng !== null,
    );

    mapped.forEach((listing) => {
      const markerIcon = L.divIcon({
        className: "map-price-icon",
        html: `<span>${money(listing.from_price)}</span>`,
        iconAnchor: [60, 18],
        iconSize: [120, 36],
      });
      const marker = L.marker([listing.lat!, listing.lng!], {
        icon: markerIcon,
      }).addTo(layer);
      const popup = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = listing.title;
      const category = document.createElement("p");
      category.textContent = categoryName(listing.category);
      const link = document.createElement("a");
      link.href = `/listing/${encodeURIComponent(listing.id)}`;
      link.textContent = "View place";
      popup.append(title, category, link);
      marker.bindPopup(popup);
    });

    if (mapped.length > 1) {
      map.fitBounds(
        mapped.map((listing) => [listing.lat!, listing.lng!] as [number, number]),
        { padding: [36, 36], maxZoom: 12 },
      );
    } else if (mapped.length === 1) {
      map.setView([mapped[0].lat!, mapped[0].lng!], 12);
    }
  }, [listings, ready]);

  return (
    <div className="map-frame">
      <div
        aria-label="Map of places"
        className="explore-map"
        ref={mapElement}
        role="application"
      />
      {error && <p className="map-error" role="alert">Map unavailable: {error}</p>}
      {ready && listings.every((listing) => listing.lat == null || listing.lng == null) && (
        <p className="map-no-results">No mapped places on this page.</p>
      )}
    </div>
  );
}
