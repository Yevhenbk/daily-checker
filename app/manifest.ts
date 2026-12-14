import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daily Checker",
    short_name: "Daily Checker",
    start_url: "/",
    display: "standalone",
    background_color: "#e9ecea",
    theme_color: "#e9ecea",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
