import type { Metadata } from "next";
import HostDashboard from "../../components/HostDashboard";

export const metadata: Metadata = {
  title: "Host dashboard",
  description: "Manage RealTravo host listings, bookings, sales, and earnings.",
  robots: { index: false, follow: false },
};

export default function HostPage() {
  return <HostDashboard />;
}
