import { dartboardIcon } from "@/lib/dartboard-icon";

export const contentType = "image/png";

export function generateImageMetadata() {
  return [192, 512].map((s) => ({
    id: String(s),
    contentType,
    size: { width: s, height: s },
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  return dartboardIcon(Number(await id));
}
