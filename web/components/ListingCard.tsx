import Link from "next/link";
import { categoryName, categoryPhotos, imageUrl, money } from "../lib/categories";
import type { ListingCardData } from "../lib/types";

export default function ListingCard({ item }: { item: ListingCardData }) {
  const photo =
    imageUrl(item.cover) ?? categoryPhotos[item.category] ?? categoryPhotos.hotel;
  const location = [item.location_name, item.region, item.country]
    .filter(Boolean)
    .join(", ");

  return (
    <Link
      className="listing-card"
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
  );
}
