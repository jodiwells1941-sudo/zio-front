export function formatUsdLabel(value: string | number): string {
  return String(value).replace(/\bUSDT\b/gi, "USD");
}
