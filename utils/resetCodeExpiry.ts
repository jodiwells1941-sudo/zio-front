const keyFor = (email: string) => `zio-password-reset-code-expiry:${email.trim().toLowerCase()}`;

export function saveResetCodeExpiry(email: string, seconds: number): number {
  const expiresAt = Date.now() + seconds * 1000;
  sessionStorage.setItem(keyFor(email), String(expiresAt));
  return expiresAt;
}

export function readResetCodeExpiry(email: string): number {
  return Number(sessionStorage.getItem(keyFor(email)) || 0);
}

export function clearResetCodeExpiry(email: string): void {
  sessionStorage.removeItem(keyFor(email));
}
