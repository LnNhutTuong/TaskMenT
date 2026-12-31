import { NextRequest, NextResponse } from "next/server";
import { serverApi } from "@/lib/axios/server";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("refresh_token")?.value;
  let status = 200;
  if (refreshToken) {
    try {
      await serverApi.post("/auth/logout", { refreshToken });
    } catch {
      status = 502;
    }
  }

  const response = NextResponse.json(
    { message: "Đăng xuất thành công." },
    { status }
  );

  // Xóa cookie access_token khỏi trình duyệt
  response.cookies.delete("access_token");
  response.cookies.delete("refresh_token");
  // xóa luôn phiên Auth0 (__session, có thể chia nhiều mảnh), không thì /api/auth/google/hoan-tat đăng nhập lại được
  request.cookies.getAll()
    .filter((c) => c.name.startsWith("__session"))
    .forEach((c) => response.cookies.delete(c.name));
  response.headers.set("Cache-Control", "no-store");

  return response;
}
