"use client";

import Image from "next/image";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { DANH_SACH_MENU } from "@/constants/menu";
import type { MucMenuCon } from "@/constants/menu";
import { useBoPhanDangChon } from "@/hooks/use-bo-phan-dang-chon";
import { usePermission } from "@/hooks/use-permission";
import { useRouter } from "next/navigation";

export function AppSidebar() {

  const router = useRouter();

  const pathname = usePathname();
  const { coQuyen, coQuyenTaiBoPhan, isLoading, laAdmin } = usePermission();
  const { boPhanId } = useBoPhanDangChon();
  const [mucMo, setMucMo] = useState<Record<string, boolean>>({});

  // Mục đang đứng: đúng đường dẫn, hoặc là trang con (ví dụ /bo-phan/abc thuộc mục /bo-phan)
  const dangDung = (duongDan: string) =>
    pathname === duongDan || pathname.startsWith(`${duongDan}/`);

  const coTheHien = (muc: Pick<MucMenuCon, "quyen" | "chiAdmin" | "theoBoPhan">) => {
    if (muc.chiAdmin) return laAdmin;
    if (!muc.quyen) return true;
    if (muc.theoBoPhan && boPhanId) return coQuyenTaiBoPhan(muc.quyen, boPhanId);
    return coQuyen(muc.quyen);
  };

  // Lọc menu và menu con theo quyền
  const menuLoc = DANH_SACH_MENU.filter(coTheHien)
    .map((muc) => ({
      ...muc,
      con: muc.con?.filter(coTheHien),
      // Mục cha trùng đường dẫn với một mục con chỉ là nhóm, không có trang riêng
      laNhom: muc.con?.some((c) => c.duongDan === muc.duongDan),
    }))
    .filter((muc) => !muc.laNhom || !!muc.con?.length);

  return (
      <Sidebar collapsible="icon">
        {/* Logo */}
        <SidebarHeader>
          <div onClick={() => router.push("/")} className="flex items-center gap-3 px-2 py-1.5 cursor-pointer hover:bg-slate-100">
              <Image src="/logo-agu.png" alt="Logo Trường Đại học An Giang" width={40} height={40} className="shrink-0" />
            <div className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
              <p className="truncate text-md font-bold text-slate-900">
                Quản lý công việc
              </p>
              <p className="truncate text-xs text-slate-600">
                Trường Đại học An Giang
              </p>
            </div>
          </div>
        </SidebarHeader>

        {/* Danh sách menu theo quyền */}
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Điều hướng</SidebarGroupLabel>
            <SidebarMenu>
              {isLoading ? (
                <SidebarMenuSkeleton />
              ) : ( 
                menuLoc.map((muc) => {
                  const Icon = muc.icon;
                  const mucCon = muc.con ?? [];
                  const coCon = mucCon.length > 0;
                  const conDangDung = mucCon.some((c) => dangDung(c.duongDan));
                  const dangMo =
                    mucMo[muc.duongDan] ??
                    (conDangDung || dangDung(muc.duongDan));

                  return (
                    <SidebarMenuItem key={muc.duongDan}>
                      <SidebarMenuButton
                        asChild
                        isActive={dangDung(muc.duongDan) && !conDangDung}
                        tooltip={muc.ten}
                        className={coCon ? "pr-7" : undefined}
                      >
                        <Link href={muc.duongDan}>
                          <Icon />
                          <span>{muc.ten}</span>
                        </Link>
                      </SidebarMenuButton>

                      {coCon && (
                        <>
                          <SidebarMenuAction
                            aria-label={
                              dangMo
                                ? `Thu gọn ${muc.ten}`
                                : `Mở rộng ${muc.ten}`
                            }
                            aria-expanded={dangMo}
                            onClick={() =>
                              setMucMo((prev) => ({
                                ...prev,
                                [muc.duongDan]: !dangMo,
                              }))
                            }
                            className="cursor-pointer"
                          >
                            <ChevronRight
                              className={`transition-transform duration-200 ${
                                dangMo ? "rotate-90" : ""
                              }`}
                            />
                          </SidebarMenuAction>

                          {dangMo && (
                            <SidebarMenuSub>
                              {mucCon.map((con) => {
                                const ConIcon = con.icon;

                                return (
                                  <SidebarMenuSubItem key={con.duongDan}>
                                    <SidebarMenuSubButton
                                      asChild
                                      isActive={dangDung(con.duongDan)}
                                    >
                                      <Link href={con.duongDan}>
                                        <ConIcon />
                                        <span>{con.ten}</span>
                                      </Link>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                );
                              })}
                            </SidebarMenuSub>
                          )}
                        </>
                      )}
                    </SidebarMenuItem>
                  );
                }) 
              )}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>

      </Sidebar>
  );
}
