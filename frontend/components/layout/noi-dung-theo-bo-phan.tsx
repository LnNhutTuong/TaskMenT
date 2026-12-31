"use client";

import { Fragment } from "react";
import { useBoPhanDangChon } from "@/hooks/use-bo-phan-dang-chon";

export function NoiDungTheoBoPhan({ children }: { children: React.ReactNode }) {
  const { boPhanId } = useBoPhanDangChon();

  // Đổi bộ phận thì dựng lại trang: về trang 1, đóng chi tiết và hộp thoại của bộ phận cũ
  return <Fragment key={boPhanId}>{children}</Fragment>;
}
