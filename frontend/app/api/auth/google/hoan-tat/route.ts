import { NextRequest, NextResponse } from "next/server";
import axios from "axios";
import { auth0 } from "@/lib/auth0";
import { serverApi } from "@/lib/axios/server";
import { cookies } from "next/headers";
import { layThoiHanCookie } from "@/lib/auth/token-cookie";
import { LoginResponse } from "@/features/auth/type/passwordLessType";

export async function GET(request: NextRequest){
    const session = await auth0.getSession();
    //co email va email da xac thuc thi moi duoc 
    if (!session?.user.email || !session.user.email_verified){
        return NextResponse.redirect(new URL("/auth/login", request.url));
    }

    try {
        const { data } = await serverApi.post<boolean>("/auth/check-email", 
            { email: session.user.email }, 
            { headers: { "x-internal-key": process.env.INTERNAL_API_KEY } 
        });
        if (!data){
            return NextResponse.redirect(new URL("/auth/login?loi=email", request.url));
        }

        const { data: phien } = await serverApi.post<LoginResponse>("/auth/passwordless-login", 
            { email: session.user.email }, 
            { headers: { "x-internal-key": process.env.INTERNAL_API_KEY } 
        });

        (await cookies()).set("access_token", phien.accessToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: layThoiHanCookie(phien.accessToken),
        });
    
        (await cookies()).set("refresh_token", phien.refreshToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          path: "/",
          maxAge: layThoiHanCookie(phien.refreshToken),
        });

        return NextResponse.redirect(new URL("/trang-chu", request.url));
    } catch (error) {
        // 403: backend từ chối tài khoản đã bị xóa
        const loi = axios.isAxiosError(error) && error.response?.status === 403 ? "khoa" : "he-thong";
        return NextResponse.redirect(new URL(`/auth/login?loi=${loi}`, request.url));
    }
}
