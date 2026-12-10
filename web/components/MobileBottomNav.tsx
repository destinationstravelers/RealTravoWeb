"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "./Icon";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/map", label: "Map", icon: "map" },
  { href: "/saved", label: "Saved", icon: "heart" },
  { href: "/my-trips", label: "Trips", icon: "trip" },
  { href: "/host", label: "Host", icon: "host" },
  { href: "/profile", label: "Profile", icon: "user" },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  if (pathname.startsWith("/listing/")) return null;

  return (
    <nav aria-label="Quick navigation" className="mobile-bottom-nav">
      {items.map((item) => {
        const active =
          pathname === item.href ||
          (item.href !== "/" && pathname.startsWith(`${item.href}/`));
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={active ? "active" : ""}
            href={item.href}
            key={item.href}
          >
            <Icon filled={active && item.icon === "heart"} name={item.icon} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
