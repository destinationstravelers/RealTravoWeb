import Link from "next/link";
import { categoryName, categoryPhotos, imageUrl, money } from "../lib/categories";
import type { ListingCardData } from "../lib/types";
import SaveListingButton from "./SaveListingButton";
import ShareListingButton from "./ShareListingButton";

export default function ListingCard({ item }: { item: ListingCardData }) {
  const fallbackPhoto =
    item.category === "attraction"
      ? categoryPhotos.hotel
      : categoryPhotos[item.category];
  const photo =
    imageUrl(item.cover) ?? fallbackPhoto ?? categoryPhotos.hotel;
  const location = [item.location_name, item.region, item.country]
    .filter(Boolean)
    .join(", ");

  return (
    <article className="listing-card">
      <Link
        className="listing-card-link"
        href={`/listing/${encodeURIComponent(item.id)}`}
        aria-label={`View ${item.title}`}
      >
        <div className="listing-image">
          <img src={photo} alt={item.title} loading="lazy" />
          <span className="listing-category">{categoryName(item.category)}</span>
        </div>
        <div className="listing-content">
          <div className="listing-title-row">
            <div className="listing-title">{item.title}</div>
            {Number(item.rating_count) > 0 && (
              <span className="rating">★ {Number(item.rating_avg).toFixed(1)}</span>
            )}
          </div>
          <div className="listing-location">
            <span aria-hidden="true">⌖</span>
            <span>{location || "East Africa"}</span>
          </div>
          <div className="listing-meta">
            {item.rating_count
              ? `${item.rating_count} ${Number(item.rating_count) === 1 ? "review" : "reviews"}`
              : "Discover this place"}
          </div>
          <div className="price-row">
            <span>Starting from</span>
            <span className="price-value">{money(item.from_price)}</span>
          </div>
        </div>
      </Link>
      <div className="listing-actions">
        <SaveListingButton listingId={item.id} listingTitle={item.title} />
        <ShareListingButton listingId={item.id} listingTitle={item.title} />
      </div>
    </article>
  );
}
