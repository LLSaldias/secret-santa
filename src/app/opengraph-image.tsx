import { ImageResponse } from "next/og";

export const alt = "Amigo invisible sin papelitos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link preview for WhatsApp and friends. Uses the app palette; default font.
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 90px",
          background: "#475985",
          color: "white",
        }}
      >
        {/* Gift box */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ width: 300, height: 70, background: "#f07da8", borderRadius: 18, display: "flex", justifyContent: "center" }}>
            <div style={{ width: 46, height: 70, background: "#fde3ee" }} />
          </div>
          <div style={{ width: 260, height: 220, background: "#e8706f", borderRadius: "0 0 22px 22px", display: "flex", justifyContent: "center" }}>
            <div style={{ width: 46, height: 220, background: "#fde3ee" }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24, flex: 1 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>
            Amigo invisible sin papelitos
          </div>
          <div style={{ fontSize: 36, color: "#e6eaf5", lineHeight: 1.3 }}>
            Pedí ideas de regalo y girá la ruleta. Solo vos sabés a quién le regalás.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
