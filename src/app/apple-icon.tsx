import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// Home-screen icon (iOS needs PNG). Same gift as icon.svg; iOS rounds the corners itself.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#475985" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ width: 120, height: 32, background: "#f07da8", borderRadius: 8, display: "flex", justifyContent: "center" }}>
            <div style={{ width: 20, height: 32, background: "#fde3ee" }} />
          </div>
          <div style={{ width: 104, height: 64, background: "#e8706f", borderRadius: "0 0 8px 8px", display: "flex", justifyContent: "center" }}>
            <div style={{ width: 20, height: 64, background: "#fde3ee" }} />
          </div>
        </div>
      </div>
    ),
    size,
  );
}
