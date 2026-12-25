import { NextRequest, NextResponse } from "next/server";
import { serverApi } from "@/lib/axios/server";
import type { AuthUser } from "@/features/auth/type/authUser";
import axios from "axios";
import { layThoiDiemHetHanCookie } from "@/lib/auth/token-cookie";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const token = request.cookies.get("access_token")?.value;

  if (!token) {
    if (request.cookies.get("refresh_token")?.value) {
      return NextResponse.json({ user: null }, { status: 401 });
    }
    return NextResponse.json({ user: null });
  }

  try {
    // Gọi BE /auth/me kèm Bearer token
    const { data: user } = await serverApi.get<AuthUser>("/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const response = NextResponse.json({ user });
    const refreshToken = request.cookies.get("refresh_token")?.value;
    const refreshHetHanLuc = refreshToken ? layThoiDiemHetHanCookie(refreshToken) : null;
    if (refreshHetHanLuc !== null) response.headers.set("X-Refresh-Expires-At", String(refreshHetHanLuc));
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
        const response = NextResponse.json({ user: null }, { status: 401 });
        response.cookies.delete("access_token");
        return response;
      }
      // Lỗi khác: giữ cookie, báo lỗi tạm thời
      return NextResponse.json({ user: null }, { status: 503 });
  }
}
