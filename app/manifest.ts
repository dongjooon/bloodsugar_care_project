import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "혈당 기록",
    short_name: "혈당 기록",
    description: "할아버지 혈당 기록장",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f4f7",
    theme_color: "#f2f4f7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
