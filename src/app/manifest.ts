import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KingdomLink",
    short_name: "KingdomLink",
    description:
      "Connecting the kingdom community. Empowering purpose. Find trusted businesses, trades, and talent and connect directly on WhatsApp.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#0B2444",
    icons: [
      {
        src: "/brand/wol-official-mark.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
