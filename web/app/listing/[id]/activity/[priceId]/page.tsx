import ListingPriceDetail from "../../../../../components/ListingPriceDetail";

type Props = {
  params: Promise<{ id: string; priceId: string }>;
};

export default async function ActivityDetailPage({ params }: Props) {
  const { id, priceId } = await params;
  return (
    <ListingPriceDetail kind="activity" listingId={id} priceId={priceId} />
  );
}
