import { NextRequest, NextResponse } from "next/server";
import { serverApi } from "@/lib/axios/server";
import axios from "axios";

export const runtime = "nodejs";

type RefreshResponse = {
  accessToken: string;
  refreshToken: string;
};

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get("refresh_token")?.value;
  if (!refreshToken) {
    return NextResponse.json({ message: "Phiên đăng nhập đã hết hạn." }, { status: 401 });
  }

  try {
    const { data } = await serverApi.post<RefreshResponse>("/auth/refresh", { refreshToken });
    const response = NextResponse.json({ message: "Đã làm mới phiên đăng nhập." });
    response.cookies.set("access_token", data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60,
    });
    response.cookies.set("refresh_token", data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return response;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const response = NextResponse.json({ message: "Phiên đăng nhập đã hết hạn." }, { status: 401 });
      response.cookies.delete("access_token");
      response.cookies.delete("refresh_token");
      return response;
    }
    return NextResponse.json({ message: "Không thể làm mới phiên đăng nhập." }, { status: 502 });
  }
}
