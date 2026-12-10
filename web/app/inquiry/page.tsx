import type { Metadata } from "next";
import InquiryForm from "../../components/InquiryForm";

export const metadata: Metadata = {
  title: "Message a host",
  description: "Ask a RealTravo host about availability, hours, or pricing.",
  robots: { index: false, follow: true },
};

type Props = {
  searchParams: Promise<{ listing?: string }>;
};

export default async function InquiryPage({ searchParams }: Props) {
  const { listing = "" } = await searchParams;
  return <InquiryForm listingId={listing} />;
}
