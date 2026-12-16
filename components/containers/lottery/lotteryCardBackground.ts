type CardPalette = "purple" | "cyan" | "green" | "gold";

function lotteryCardPalette(color: string, name = ""): CardPalette {
  const brand = name.trim().toUpperCase();
  if (brand.startsWith("XCU")) return "purple";
  if (brand.startsWith("ZCU")) return "cyan";
  if (brand.startsWith("CBU")) return "gold";

  const hex = color.replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return "purple";

  const red = parseInt(hex.slice(0, 2), 16) / 255;
  const green = parseInt(hex.slice(2, 4), 16) / 255;
  const blue = parseInt(hex.slice(4, 6), 16) / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  if (delta < 0.08) return "purple";

  let hue = 0;
  if (max === red) hue = ((green - blue) / delta) % 6;
  else if (max === green) hue = (blue - red) / delta + 2;
  else hue = (red - green) / delta + 4;
  hue = (hue * 60 + 360) % 360;

  if (hue >= 30 && hue <= 75) return "gold";
  if (hue > 75 && hue < 145) return "green";
  if (hue >= 145 && hue <= 220) return "cyan";
  return "purple";
}

export function lotteryCardBackground(color: string, name = ""): string {
  const palette = lotteryCardPalette(color, name);
  if (palette === "gold") return "/images/lottery/card-demo-gold.png";
  if (palette === "cyan" || palette === "green") return "/images/lottery/card-demo-cyan.png";
  return "/images/lottery/card-demo-purple.png";
}

export function lotteryCardAccent(color: string, name = ""): string {
  const palette = lotteryCardPalette(color, name);
  if (palette === "gold") return "#ffc43b";
  if (palette === "cyan") return "#00d5e8";
  if (palette === "green") return "#58d796";
  return "#ce42f5";
}

