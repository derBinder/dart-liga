import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// White TSG dart logo (1024x748) on the club red; read once at module scope.
const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "assets/tsg-logo-white.png"))).toString("base64")}`;

export function dartboardIcon(size: number) {
  const w = Math.round(size * 0.8);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#DC0D15",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain img only */}
      <img src={logo} width={w} height={Math.round((w * 748) / 1024)} alt="" />
    </div>,
    { width: size, height: size },
  );
}
