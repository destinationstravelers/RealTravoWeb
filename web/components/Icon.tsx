import type { ReactNode, SVGProps } from "react";

export type IconName =
  | "bell"
  | "home"
  | "map"
  | "heart"
  | "trip"
  | "host"
  | "user"
  | "share"
  | "search"
  | "pin"
  | "hotel"
  | "resort"
  | "camp"
  | "bed"
  | "campfire"
  | "guide"
  | "chevron-left"
  | "chevron-right"
  | "close";

type Props = SVGProps<SVGSVGElement> & {
  name: IconName;
  filled?: boolean;
};

export default function Icon({ name, filled = false, ...props }: Props) {
  const fill = filled ? "currentColor" : "none";
  const paths: Record<IconName, ReactNode> = {
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" />,
    map: (
      <>
        <path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z" />
        <path d="M9 3v15M15 6v15" />
      </>
    ),
    heart: <path d="M20.8 8.7c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.6Z" />,
    trip: (
      <>
        <rect x="3" y="6" width="18" height="15" rx="2" />
        <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 11h18M10 14h4" />
      </>
    ),
    host: (
      <>
        <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6M9 9h.01M15 9h.01" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    share: (
      <>
        <circle cx="18" cy="5" r="3" />
        <circle cx="6" cy="12" r="3" />
        <circle cx="18" cy="19" r="3" />
        <path d="m8.6 10.5 6.8-4M8.6 13.5l6.8 4" />
      </>
    ),
    search: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 5 5" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    hotel: (
      <>
        <path d="M3 21h18M5 21V5h14v16M9 9h2m2 0h2m-6 4h2m2 0h2m-5 8v-4h4v4" />
      </>
    ),
    resort: (
      <>
        <circle cx="18" cy="6" r="3" />
        <path d="M2 21h20M5 21V12h9v9M7 15h2m2 0h1m7-5-2 2m4-2-2 2m-5-2-2 2" />
      </>
    ),
    camp: <path d="m3 20 9-16 9 16H3Zm9-16v16m-4-7h8" />,
    bed: (
      <>
        <path d="M3 18V7m18 11v-6a2 2 0 0 0-2-2H8a3 3 0 0 0-3 3v5M3 14h18M3 21v-3m18 3v-3" />
        <path d="M7 11h2" />
      </>
    ),
    campfire: (
      <>
        <path d="M12 17c3 0 5-2 5-5 0-2-1-4-3-6 0 3-2 4-2 4s0-3-2-5c0 3-3 5-3 8a5 5 0 0 0 5 4Z" />
        <path d="m7 20 10 2m0-2L7 22" />
      </>
    ),
    guide: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z" />
      </>
    ),
    "chevron-left": <path d="m15 18-6-6 6-6" />,
    "chevron-right": <path d="m9 18 6-6-6-6" />,
    close: <path d="m18 6-12 12M6 6l12 12" />,
  };

  return (
    <svg
      aria-hidden="true"
      fill={name === "heart" ? fill : "none"}
      height="20"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="20"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
