
import { NextRequest, NextResponse } from "next/server";
import { serverApi } from "@/lib/axios/server";
import { layThoiDiemHetHanCookie } from "@/lib/auth/token-cookie";

async function handleRequest(request: NextRequest) {
  // Lấy đường dẫn sau /api
  const path = request.nextUrl.pathname.replace(/^\/api/, "");

  // Lấy query params, ví dụ ?page=1
  const params = request.nextUrl.searchParams;

  // Đọc body dưới dạng bytes để không làm hỏng tệp nhị phân.
  const buf =
    request.method === "GET" || request.method === "HEAD"
      ? Buffer.alloc(0)
      : Buffer.from(await request.arrayBuffer());

  try {
    const response = await serverApi.request({
      method: request.method,
      url: path,
      params,
      data: buf.length ? buf : undefined,
      timeout: 60000,
      headers: {
        "Content-Type":
          request.headers.get("content-type") || "application/json",
      },
      // Cho phép nhận cả status 400, 401, 404, 500...
      validateStatus: () => true,
    });

    const ketQua = response.status === 204
      ? new NextResponse(null, { status: 204 })
      : NextResponse.json(response.data, { status: response.status });
    const refreshToken = request.cookies.get("refresh_token")?.value;
    const refreshHetHanLuc = refreshToken ? layThoiDiemHetHanCookie(refreshToken) : null;
    if (refreshHetHanLuc !== null) ketQua.headers.set("X-Refresh-Expires-At", String(refreshHetHanLuc));
    return ketQua;
  } catch {
    return NextResponse.json(
      { message: "Không thể kết nối đến Backend" },
      { status: 502 },
    );
  }
}

// Hỗ trợ các phương thức HTTP
export const GET = handleRequest;
export const POST = handleRequest;
export const PATCH = handleRequest;
export const PUT = handleRequest;
export const DELETE = handleRequest;
