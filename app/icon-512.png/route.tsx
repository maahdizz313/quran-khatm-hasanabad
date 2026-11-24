import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #190C33 0%, #0D051F 100%)",
          borderRadius: "120px",
          border: "24px solid #9333EA",
        }}
      >
        <svg width="400" height="400" viewBox="0 0 512 512" fill="none">
          <path d="M148 415L256 320L364 415H316L256 362L196 415H148Z" fill="#F59E0B" />
          <path d="M135 305L256 355L377 305L360 330L256 373L152 330L135 305Z" fill="#B45309" />
          <path d="M115 195C170 182 220 195 256 226C292 195 342 182 397 195L384 322C335 310 292 322 256 346C220 322 177 310 128 322L115 195Z" fill="#7E22CE" />
          <path d="M128 176C177 163 220 176 256 210V326C220 298 177 288 134 300L128 176Z" fill="#F8FAFC" />
          <path d="M384 176C335 163 292 176 256 210V326C292 298 335 288 378 300L384 176Z" fill="#EDE9FE" />
          <path d="M256 96L264 117L285 125L264 133L256 154L248 133L227 125L248 117L256 96Z" fill="#FDE047" />
        </svg>
      </div>
    ),
    { width: 512, height: 512 }
  );
}
