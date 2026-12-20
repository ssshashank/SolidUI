import { createMemo } from "solid-js";

type BGColorMode = "default" | "soft-bg";

type CreateBGColorOptions = {
  mode?: BGColorMode;
};

const stringToHexColor = (str: string) => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 4) - hash);
  }

  const color = (hash & 0x00ffffff).toString(16);
  return `#${"00000".substring(0, 6 - color.length) + color}`;
};

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

const getHexLuminance = (color: string) => {
  const hex = color.replace("#", "");
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

// Black or white, whichever reads better on the fill (WCAG contrast). The old brightness cut-off gave white on mid colours such as cyan (2.3:1).
// Both modes use it now; "soft-bg" is kept as an accepted option.
const getTextColor = (hex: string, _mode: BGColorMode = "default") => {
  const l = getHexLuminance(hex);
  const onWhite = 1.05 / (l + 0.05);
  const onBlack = (l + 0.05) / 0.05;
  return onBlack >= onWhite ? "#000000" : "#ffffff";
};

const createBGColorGenerator = (
  name: string | (() => string | undefined) = "John Doe",
  options?: CreateBGColorOptions,
) => {
  const hexColor = createMemo(() => {
    const currentName = typeof name === "function" ? name() : name;
    return stringToHexColor(currentName ?? "");
  });

  const textColor = createMemo(() => getTextColor(hexColor(), options?.mode));

  return [hexColor, textColor] as const;
};

export { createBGColorGenerator, getTextColor, stringToHexColor };
