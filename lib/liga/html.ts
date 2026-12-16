import type { HTMLElement } from "node-html-parser";
import { normalizeName } from "./text";

export function cellText(el: HTMLElement): string {
  return normalizeName(el.text);
}
