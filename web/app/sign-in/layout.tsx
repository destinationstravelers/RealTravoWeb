import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in or create an account",
  description:
    "Sign in to save places, request bookings, and manage your RealTravo trips.",
  alternates: { canonical: "/sign-in" },
};

export default function SignInLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
