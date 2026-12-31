"use client";

import { useSyncExternalStore } from "react";
import { useAuth } from "./use-auth";

const KHOA_LUU = "boPhanDangChon";
const nguoiNghe = new Set<() => void>();

function docDaLuu() {
  return localStorage.getItem(KHOA_LUU) ?? "";
}

function dangKy(thongBao: () => void) {
  nguoiNghe.add(thongBao);
  // "storage" báo khi tab khác đổi bộ phận
  window.addEventListener("storage", thongBao);
  return () => {
    nguoiNghe.delete(thongBao);
    window.removeEventListener("storage", thongBao);
  };
}

function chonBoPhan(boPhanId: string) {
  if (boPhanId) localStorage.setItem(KHOA_LUU, boPhanId);
  else localStorage.removeItem(KHOA_LUU);
  nguoiNghe.forEach((thongBao) => thongBao());
}

// Bộ phận đang chọn trên thanh đầu trang. Chuỗi rỗng nghĩa là tất cả bộ phận.
export function useBoPhanDangChon() {
  const { user } = useAuth();
  const daLuu = useSyncExternalStore(dangKy, docDaLuu, () => "");
  // Bỏ lựa chọn cũ nếu người dùng không còn thuộc bộ phận đó
  const hopLe = !user || user.laAdmin || user.boPhan.some((bp) => bp.idBoPhan === daLuu);

  return { boPhanId: hopLe ? daLuu : "", chonBoPhan };
}
