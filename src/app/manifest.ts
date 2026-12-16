import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KingdomLink",
    short_name: "KingdomLink",
    description:
      "Connecting the kingdom community. Empowering purpose. Find trusted businesses, trades, and talent and connect directly on WhatsApp.",
    start_url: "/",
    display: "standalone",
    background_color: "#F6F9F7",
    theme_color: "#064E29",
    icons: [
      {
        src: "/brand/kingdomlink-mark.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
