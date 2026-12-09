import BookingForm from "../../components/BookingForm";

type Props = {
  searchParams: Promise<{ listing?: string; price?: string }>;
};

export default async function BookingPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <BookingForm listingId={params.listing ?? ""} initialPriceId={params.price ?? ""} />
  );
}
