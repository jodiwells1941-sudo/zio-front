/** Apply the saved theme opacity to the accent color without fading card content. */
export function lotteryThemeColor(color: string, opacity?: number | null): string {
  if (!/^#[0-9a-f]{6}$/i.test(color)) return color;
  const percent = opacity == null ? 100 : Number(opacity);
  const safePercent = Number.isFinite(percent) ? Math.min(100, Math.max(0, percent)) : 100;
  const alpha = Math.round(safePercent * 255 / 100).toString(16).padStart(2, '0');
  return alpha === 'ff' ? color : `${color}${alpha}`;
}
