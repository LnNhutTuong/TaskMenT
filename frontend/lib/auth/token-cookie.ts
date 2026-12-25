export function layThoiHanCookie(token: string) {
  const hetHanLuc = layThoiDiemHetHanCookie(token);
  if (hetHanLuc === null) return 0;
  return Math.max(0, Math.floor(hetHanLuc / 1000) - Math.floor(Date.now() / 1000));
}

export function layThoiDiemHetHanCookie(token: string) {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { exp?: unknown };
    if (typeof decoded.exp !== "number") return null;
    return decoded.exp * 1000;
  } catch {
    return null;
  }
}
