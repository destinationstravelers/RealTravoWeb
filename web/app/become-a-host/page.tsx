import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Become a RealTravo host",
  description:
    "Learn how to host hotels, resorts, campsites, trips, and tours on RealTravo.",
  keywords: [
    "become a host",
    "list a hotel",
    "list a campsite",
    "RealTravo host",
  ],
  alternates: { canonical: "/become-a-host" },
};

export default function BecomeHostPage() {
  return (
    <div className="page-width content-section">
      <div className="page-intro">
        <span className="eyebrow">Share your place or expertise</span>
        <h1>Become a RealTravo host</h1>
        <p>
          Welcome travelers to your hotel, resort, campsite, or guided tour
          business.
        </p>
      </div>
      <section className="panel host-onboarding">
        <h2>What you&apos;ll need</h2>
        <ul className="host-requirements">
          <li>A RealTravo account and identity verification.</li>
          <li>Business registration details and supporting documents.</li>
          <li>For hotels, resorts, and campsites, the applicable tourism and
            operating documents.</li>
        </ul>
        <p>
          Applications are reviewed before listings can be published. Once
          approved, manage your listings, bookings, and sales from the host
          dashboard.
        </p>
        <div className="host-actions">
          <Link
            className="button"
            href={`/sign-in?next=${encodeURIComponent("/host")}`}
          >
            Sign in to continue
          </Link>
          <Link className="button button-secondary" href="/host">
            Open host dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
