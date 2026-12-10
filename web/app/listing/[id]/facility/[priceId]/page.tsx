import ListingPriceDetail from "../../../../../components/ListingPriceDetail";

type Props = {
  params: Promise<{ id: string; priceId: string }>;
};

export default async function FacilityDetailPage({ params }: Props) {
  const { id, priceId } = await params;
  return (
    <ListingPriceDetail kind="facility" listingId={id} priceId={priceId} />
  );
}
