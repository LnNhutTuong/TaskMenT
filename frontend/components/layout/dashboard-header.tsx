"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Menu } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { DANH_SACH_MENU } from "@/constants/menu";
import { useAuth } from "@/hooks/use-auth";
import { useBoPhanDangChon } from "@/hooks/use-bo-phan-dang-chon";
import { NutDoiBoPhan } from "@/components/layout/nut-doi-bo-phan";

type MucBreadcrumb = {
  ten: string;
  duongDan?: string;
};

function layChuCaiDau(ten?: string): string {
  if (!ten) return "U";
  const tu = ten.trim().split(/\s+/);
  if (tu.length === 1) return tu[0].charAt(0).toUpperCase();
  return `${tu[0].charAt(0)}${tu[tu.length - 1].charAt(0)}`.toUpperCase();
}

function layBreadcrumb(pathname: string): MucBreadcrumb[] {
  const khop = (duongDan: string) =>
    pathname === duongDan || pathname.startsWith(`${duongDan}/`);

  for (const muc of DANH_SACH_MENU) {
    if (muc.duongDan === "/trang-chu") continue;

    const con = muc.con?.find((c) => khop(c.duongDan));
    if (con) {
      return [
        { ten: muc.ten, duongDan: muc.duongDan },
        { ten: con.ten },
      ];
    }
    if (khop(muc.duongDan)) {
      return [{ ten: muc.ten }];
    }
  }

  return [];
}

export function DashboardHeader() {
  const pathname = usePathname();
  const { user, isLoading, logout, isLoggingOut } = useAuth();

  const { boPhanId } = useBoPhanDangChon();
  const { toggleSidebar } = useSidebar();

  const danhSachBreadcrumb = layBreadcrumb(pathname);
  const boPhanHienVaiTro =
    user?.boPhan?.find((bp) => bp.idBoPhan === boPhanId) ?? user?.boPhan?.[0];
  const vaiTroNgan = user?.laAdmin ? "Quản trị" : boPhanHienVaiTro?.vaiTro?.ten;

  return (
    <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 md:gap-4 md:px-6">
      {/* Bên trái: nút mở sidebar trên mobile + Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex items-center gap-2 lg:hidden">
          <Button type="button" variant="outline" size="lg" className="px-3" onClick={toggleSidebar}>
            <Menu />
            Menu
          </Button>
          <Separator orientation="vertical" className="h-4 max-sm:hidden" />
        </div>

        <Breadcrumb className="max-sm:hidden">
          <BreadcrumbList className="flex-nowrap whitespace-nowrap">
            <BreadcrumbItem className={danhSachBreadcrumb.length ? "max-sm:hidden" : undefined}>
              {danhSachBreadcrumb.length === 0 ? (
                <BreadcrumbPage className="font-medium text-slate-900">
                  Trang chủ
                </BreadcrumbPage>
              ) : (
                <BreadcrumbLink
                  render={<Link href="/trang-chu" />}
                  className="text-slate-500 hover:text-slate-900"
                >
                  Trang chủ
                </BreadcrumbLink>
              )}
            </BreadcrumbItem>

            {danhSachBreadcrumb.map((muc, index) => {
              const laMucCuoi = index === danhSachBreadcrumb.length - 1;

              return (
                <span
                  key={muc.ten}
                  className={`inline-flex min-w-0 items-center gap-1.5 ${laMucCuoi ? "" : "max-sm:hidden"}`}
                >
                  <BreadcrumbSeparator className="text-slate-300 max-sm:hidden">
                    /
                  </BreadcrumbSeparator>
                  <BreadcrumbItem>
                    {laMucCuoi || !muc.duongDan ? (
                      <BreadcrumbPage className="font-medium text-slate-900">
                        {muc.ten}
                      </BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink
                        render={<Link href={muc.duongDan} />}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        {muc.ten}
                      </BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </span>
              );
            })}
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Bên phải: đổi bộ phận + thông tin người dùng + dropdown đăng xuất */}
      <div className="flex shrink-0 items-center gap-2">
        <NutDoiBoPhan />
        {isLoading ? (
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <Skeleton className="size-8 rounded-full" />
            <div className="hidden space-y-1.5 sm:block">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>
        ) : user ? (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-left sm:px-2 transition-colors outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-slate-300">
              <Avatar className="size-8 border border-slate-200">
                <AvatarImage
                  src={user.anhDaiDien ?? undefined}
                  alt={user.ten}
                />
                <AvatarFallback className="bg-slate-100 text-xs font-medium text-slate-700">
                  {layChuCaiDau(user.ten)}
                </AvatarFallback>
              </Avatar>

              <div className="hidden min-w-0 xl:block">
                <div className="flex items-center gap-1.5">
                  <span className="max-w-40 truncate text-sm font-medium text-slate-900">
                    {user.ten}
                  </span>
                  {vaiTroNgan && (
                    <Badge
                      variant="secondary"
                      className="border-slate-200 bg-slate-100 px-1.5 py-0 text-xs font-medium text-slate-600"
                    >
                      {vaiTroNgan}
                    </Badge>
                  )}
                </div>
                <p className="max-w-52 truncate text-xs text-slate-500">
                  {user.email}
                </p>
              </div>

              <ChevronDown className="size-4 shrink-0 text-slate-400" />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              <div className="border-b border-slate-100 px-2 py-1.5 xl:hidden">
                <p className="truncate text-sm font-medium text-slate-900">
                  {user.ten}
                </p>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
              </div>
              <DropdownMenuItem
                variant="destructive"
                disabled={isLoggingOut}
                onClick={() => logout()}
                className="cursor-pointer"
              >
                <LogOut />
                <span>
                  {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                </span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
    </header>
  );
}
