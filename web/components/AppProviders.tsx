"use client";

import type { ReactNode } from "react";
import { WishlistProvider } from "./WishlistProvider";

export default function AppProviders({ children }: { children: ReactNode }) {
  return <WishlistProvider>{children}</WishlistProvider>;
}
