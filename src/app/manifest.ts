import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Well of Life Business Directory",
    short_name: "WOL Directory",
    description:
      "Find trusted businesses and services in RCCG Well of Life Youth Church, Lekki-Epe, Lagos.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFAF9",
    theme_color: "#130656",
    icons: [
      {
        src: "/brand/wol-official-mark.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
