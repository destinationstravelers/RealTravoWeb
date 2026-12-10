export type ListingCategory =
  | "hotel"
  | "resort"
  | "campsite"
  | "activity"
  | "event"
  | "guide";

export type ListingCategoryValue = ListingCategory | "attraction";

export type ListingCardData = {
  id: string;
  category: ListingCategoryValue;
  title: string;
  country: string | null;
  region: string | null;
  location_name?: string | null;
  cover: string | null;
  rating_avg: number | null;
  rating_count: number | null;
  from_price: number | null;
  lat?: number | null;
  lng?: number | null;
  event_date?: string | null;
  facilities?: string[] | null;
};

export type ListingData = ListingCardData & {
  description: string | null;
  photos: string[] | null;
  video_url?: string | null;
  entrance_fee_free?: boolean | null;
  accommodation_available?: boolean | null;
  schedule_type?: string | null;
  starts_on?: string | null;
  ends_on?: string | null;
  open_days?: string[] | null;
  opening_hours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  open_time?: string | null;
  close_time?: string | null;
  meeting_point?: string | null;
  pickup_from_guest_location?: boolean | null;
  pickup_fee?: number | null;
  parent_listing_id?: string | null;
  providers?: { business_name: string | null } | null;
};

export type VenueEventData = Pick<
  ListingCardData,
  | "id"
  | "title"
  | "event_date"
  | "cover"
  | "from_price"
  | "country"
  | "region"
  | "location_name"
> & {
  category: "event";
};

export type ListingPrice = {
  id: string;
  listing_id: string;
  kind: string;
  label: string;
  price: number;
  unit: string;
  audience: string;
  is_optional?: boolean;
  is_available?: boolean;
  available_units?: number | null;
  max_guests?: number | null;
  description?: string | null;
  photo_url?: string | null;
  photo_urls?: string[] | null;
  video_url?: string | null;
};
