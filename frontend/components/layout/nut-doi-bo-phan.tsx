"use client";

import { useEffect, useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Building2, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { DANH_SACH_MENU } from "@/constants/menu";
import { useAuth } from "@/hooks/use-auth";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useBoPhanDangChon } from "@/hooks/use-bo-phan-dang-chon";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";

function layMucMenu(pathname: string) {
  return DANH_SACH_MENU.flatMap((muc) => [...(muc.con ?? []), muc]).find(
    (muc) => pathname === muc.duongDan || pathname.startsWith(`${muc.duongDan}/`),
  );
}

export function NutDoiBoPhan() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { coQuyenTaiBoPhan } = usePermission();
  const { boPhanId, chonBoPhan } = useBoPhanDangChon();
  const { data: cayBoPhan, isLoading, isError, refetch } = useCayBoPhan(false);

  const dsBoPhan = useMemo(
    () =>
      lamPhang(cayBoPhan ?? []).filter(
        (bp) =>
          !bp.ngungHoatDong &&
          (user?.laAdmin || user?.boPhan.some((thanhVien) => thanhVien.idBoPhan === bp.id)),
      ),
    [cayBoPhan, user],
  );

  const muc = layMucMenu(pathname);
  const toanTruong = !!muc && !muc.theoBoPhan && muc.duongDan !== "/trang-chu";
  const khongDuocXem =
    !!user && !!boPhanId && !!muc?.theoBoPhan && !!muc.quyen && !coQuyenTaiBoPhan(muc.quyen, boPhanId);

  // Đang ở trang mà bộ phận mới chọn không cho xem thì về trang chính
  useEffect(() => {
    if (khongDuocXem) router.replace("/trang-chu");
  }, [khongDuocXem, router]);

  if (!user || isLoading) return <Skeleton className="h-9 w-40" />;

  if (isError) {
    return (
      <Button type="button" variant="outline" size="lg" onClick={() => refetch()}>
        Tải lại bộ phận
      </Button>
    );
  }

  if (toanTruong) {
    return (
      <Button type="button" variant="outline" size="lg" className="border-dashed" disabled>
        <Building2 />
        Toàn trường
      </Button>
    );
  }

  if (!dsBoPhan.length) return null;

  const nhanTatCa = user.laAdmin ? "Tất cả bộ phận" : "Tất cả bộ phận của tôi";
  const tenDangChon = dsBoPhan.find((bp) => bp.id === boPhanId)?.ten ?? nhanTatCa;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Đổi bộ phận, đang chọn ${tenDangChon}`}
        render={<Button type="button" variant="outline" size="lg" />}
      >
        <Building2 />
        <span className="hidden max-w-36 truncate lg:inline xl:max-w-56">{tenDangChon}</span>
        <ChevronDown />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Bộ phận đang làm việc</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={boPhanId} onValueChange={chonBoPhan}>
            <DropdownMenuRadioItem value="" closeOnClick className="cursor-pointer py-2">
              {nhanTatCa}
            </DropdownMenuRadioItem>
            {dsBoPhan.map((bp) => {
              const vaiTro = user.boPhan.find((thanhVien) => thanhVien.idBoPhan === bp.id)?.vaiTro.ten;

              return (
                <DropdownMenuRadioItem key={bp.id} value={bp.id} closeOnClick className="cursor-pointer py-2">
                  <span className="min-w-0">
                    <span className="block truncate">{bp.ten}</span>
                    {vaiTro && <span className="block text-xs text-muted-foreground">{vaiTro}</span>}
                  </span>
                </DropdownMenuRadioItem>
              );
            })}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
