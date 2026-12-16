import type { CSSProperties } from "react";
import { lotteryThemeColor } from "./lotteryThemeOpacity";

export type WinnerTheme = {
  theme_color?: string | null;
  theme_opacity?: number | null;
  theme_colors?: { primary?: string | null } | null;
};

export function winnerCardThemeStyle(lottery: WinnerTheme, round?: WinnerTheme): CSSProperties {
  const savedColor = round?.theme_color ?? round?.theme_colors?.primary
    ?? lottery.theme_color ?? lottery.theme_colors?.primary;
  const color = savedColor && /^#[0-9a-f]{6}$/i.test(savedColor) ? savedColor : "#a855f7";
  return { "--lottery-primary": lotteryThemeColor(color, round?.theme_opacity ?? lottery.theme_opacity) } as CSSProperties;
}
