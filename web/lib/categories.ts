import type { ListingCategory } from "./types";

export const categories: { key: ListingCategory; label: string }[] = [
  { key: "hotel", label: "Hotels" },
  { key: "resort", label: "Resorts" },
  { key: "campsite", label: "Campsites" },
  { key: "attraction", label: "Attractions" },
  { key: "activity", label: "Activities" },
  { key: "event", label: "Events" },
  { key: "guide", label: "Trips & tours" },
];

export const categoryPhotos: Record<ListingCategory, string> = {
  hotel:
    "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80",
  resort:
    "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=900&q=80",
  campsite:
    "https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?auto=format&fit=crop&w=900&q=80",
  attraction:
    "https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=900&q=80",
  activity:
    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80",
  event:
    "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80",
  guide:
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=900&q=80",
};

export function imageUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function categoryName(category: string | null | undefined) {
  return categories.find((item) => item.key === category)?.label ?? "Place";
}

export function money(value: number | string | null | undefined) {
  if (value == null || !Number.isFinite(Number(value))) return "Price on request";
  if (Number(value) === 0) return "Free";
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number(value));
}
