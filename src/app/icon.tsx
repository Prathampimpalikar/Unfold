import { ImageResponse } from "next/og";
import { theme } from "@/config/theme.config";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          background: theme.colors.ink,
          color: theme.colors.acid,
          fontSize: 38,
          fontWeight: 800,
          borderRadius: 14,
        }}
      >
        {theme.brand.name.charAt(0)}
        <div
          style={{
            position: "absolute",
            right: 9,
            top: 9,
            width: 10,
            height: 10,
            borderRadius: 10,
            background: theme.colors.orange,
          }}
        />
      </div>
    ),
    size,
  );
}
