import { NextRequest, NextResponse } from "next/server";
import { serverApi } from "@/lib/axios/server";
import axios from "axios";
import { layThoiHanCookie, layThoiDiemHetHanCookie } from "@/lib/auth/token-cookie";

export const runtime = "nodejs";

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
};

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("refresh_token")?.value;
  if (!refreshToken) {
    const response = NextResponse.json({ message: "Phiên đăng nhập đã hết hạn." }, { status: 401 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  try {
    const { data } = await serverApi.post<RefreshResponse>("/auth/refresh", { refreshToken });
    const response = NextResponse.json({ message: "Đã làm mới phiên đăng nhập." });
    response.cookies.set("access_token", data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: layThoiHanCookie(data.accessToken),
    });
    response.cookies.set("refresh_token", data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: layThoiHanCookie(data.refreshToken),
    });
    response.headers.set("Cache-Control", "no-store");
    const refreshHetHanLuc = layThoiDiemHetHanCookie(data.refreshToken);
    if (refreshHetHanLuc !== null) response.headers.set("X-Refresh-Expires-At", String(refreshHetHanLuc));
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const response = NextResponse.json({ message: "Phiên đăng nhập đã hết hạn." }, { status: 401 });
      response.cookies.delete("access_token");
      response.cookies.delete("refresh_token");
      response.headers.set("Cache-Control", "no-store");
      return response;
    }
    const response = NextResponse.json({ message: "Không thể làm mới phiên đăng nhập." }, { status: 502 });
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
}
