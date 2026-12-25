import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
import { verifyOtpRequestSchema } from "@/features/auth/schema/passwordless.schema";
import { serverApi } from "@/lib/axios/server";
import type { LoginResponse } from "@/features/auth/type/passwordLessType";
import axios from "axios";
import { cookies } from "next/headers"
import { layThoiHanCookie, layThoiDiemHetHanCookie } from "@/lib/auth/token-cookie";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    // 1. Kiểm tra Content-Type
    if (!request.headers.get("content-type")?.includes("application/json")) {
      return NextResponse.json(
        { message: "Yêu cầu không hợp lệ." },
        { status: 415 },
      );
    }

    if (!process.env.INTERNAL_API_KEY) {
      return NextResponse.json(
        { message: "Lỗi hệ thống." },
        { status: 500 },
      );
    }

    // 2. Parse body + Validate bằng Zod
    const body: unknown = await request.json();
    const parsed = verifyOtpRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { message: "Email hoặc mã xác minh không hợp lệ." },
        { status: 400 },
      );
    }

    const { email, code } = parsed.data;

    // 3. Verify OTP qua Auth0
    await auth0.passwordless.verify({
      connection: "email",
      email,
      verificationCode: code,
    });

    // 4. Gọi Backend lấy JWT bằng Axios (có type cho response)
    let beResponse;
    try{
      beResponse = await serverApi.post<LoginResponse>(
      "/auth/passwordless-login",
      { email },
      {
        headers: {
          "x-internal-key": process.env.INTERNAL_API_KEY,
        },
        timeout: 30000,
      },
    );}
    catch(error){
      if(axios.isAxiosError(error) && error.response?.status === 403){
        return NextResponse.json(
          {message: "Email chưa có quyền truy cập"},
          {status: 403}
        )
      }
      return NextResponse.json(
        { message: "Hệ thống đang gặp sự cố, mã vừa nhập đã được dùng. Vui lòng xin mã mới và thử lại." },
        { status: 502 },
      );
    }

    if(!beResponse){
      return NextResponse.json(
        { message: "Lỗi hệ thống." },
        { status: 500 },
      );
    }

    const { accessToken, nguoiDung } = beResponse.data;

    // 5. Set accessToken vào httpOnly cookie + trả response
    (await cookies()).set("access_token", accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: layThoiHanCookie(accessToken),
    });
    (await cookies()).set("refresh_token", beResponse.data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: layThoiHanCookie(beResponse.data.refreshToken),
    });

    const response = NextResponse.json({
      message: "Đăng nhập thành công.",
      redirectTo: "/trang-chu",
      nguoiDung,
    });
    response.headers.set("Cache-Control", "no-store");
    const refreshHetHanLuc = layThoiDiemHetHanCookie(beResponse.data.refreshToken);
    if (refreshHetHanLuc !== null) response.headers.set("X-Refresh-Expires-At", String(refreshHetHanLuc));
    return response;
    
  } catch (error) {
    return NextResponse.json(
      { message: "Mã xác minh không đúng, đã hết hạn hoặc không thể sử dụng." },
      { status: 400 },
    );
  }
}
