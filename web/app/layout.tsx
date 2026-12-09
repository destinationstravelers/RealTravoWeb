import type { Metadata } from "next";
import type { ReactNode } from "react";
import SiteHeader from "../components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "RealTravo | Find your next escape",
  description:
    "Discover places to stay and things to do across East Africa with RealTravo.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html data-scroll-behavior="smooth" lang="en">
      <body>
        <SiteHeader />
        <main>{children}</main>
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
      </body>
    </html>
  );
}
