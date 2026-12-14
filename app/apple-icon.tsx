import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS ignores SVG icons and rounds the corners itself.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#ffd60a" }}>
        <svg width="180" height="180" viewBox="0 0 180 180">
          <path
            d="M48 94l29 29 56-62"
            fill="none"
            stroke="#17201c"
            strokeWidth="20"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    size,
  );
}
