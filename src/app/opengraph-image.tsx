import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

export const alt = `${siteConfig.name} — ${siteConfig.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default share preview (WhatsApp, LinkedIn, Facebook, X) for any page without its own image. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#1f3d2f", color: "#f7f3ea" }}>
        <div style={{ fontSize: 28, letterSpacing: 8, color: "#c9a24b", textTransform: "uppercase" }}>{siteConfig.name}</div>
        <div style={{ fontSize: 84, marginTop: 24, lineHeight: 1.1 }}>{siteConfig.tagline}</div>
        <div style={{ fontSize: 30, marginTop: 32, color: "#d9d4c5", maxWidth: 900 }}>Luxury tours, honeymoon escapes and private journeys across India and the world.</div>
      </div>
    ),
    size,
  );
}
