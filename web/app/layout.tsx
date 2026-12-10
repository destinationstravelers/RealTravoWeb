import type { Metadata } from "next";
import type { ReactNode } from "react";
import AppProviders from "../components/AppProviders";
import MobileBottomNav from "../components/MobileBottomNav";
import SiteHeader from "../components/SiteHeader";
import "leaflet/dist/leaflet.css";
import "./globals.css";

const siteOrigin =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : undefined);

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: {
    default: "RealTravo | Find your next escape",
    template: "%s | RealTravo",
  },
  description:
    "Discover places to stay and things to do across East Africa with RealTravo.",
  applicationName: "RealTravo",
  keywords: [
    "East Africa travel",
    "hotels",
    "resorts",
    "campsites",
    "guided tours",
    "travel experiences",
  ],
  openGraph: {
    type: "website",
    siteName: "RealTravo",
    title: "RealTravo | Find your next escape",
    description:
      "Discover places to stay and things to do across East Africa with RealTravo.",
    ...(siteOrigin ? { images: ["/realtravo-logo.png"] } : {}),
  },
  twitter: {
    card: "summary_large_image",
    title: "RealTravo | Find your next escape",
    description:
      "Discover places to stay and things to do across East Africa with RealTravo.",
    ...(siteOrigin ? { images: ["/realtravo-logo.png"] } : {}),
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body>
        <AppProviders>
          <SiteHeader />
          <main>{children}</main>
          <MobileBottomNav />
          <footer className="site-footer">
            <div className="page-width footer-inner">
              <a className="footer-brand" href="/">
                RealTravo
              </a>
              <span>Find a place. Make a memory.</span>
              <span className="footer-legal">
                <a href="/legal?kind=terms">Terms</a>
                <a href="/legal?kind=privacy">Privacy</a>
              </span>
              <span>© {new Date().getFullYear()} RealTravo</span>
            </div>
          </footer>
        </AppProviders>
      </body>
    </html>
  );
}
