import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Messages",
  description: "See responses to your RealTravo host inquiries.",
  robots: { index: false, follow: false },
};

export default function MessagesLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
