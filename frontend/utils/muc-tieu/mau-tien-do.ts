export function layMauTienDo(tienDo: number) {
  if (tienDo > 100) {
    return { thanh: "bg-emerald-700", nhan: "font-semibold text-emerald-700" };
  }

  if (tienDo >= 100) {
    return { thanh: "bg-emerald-600", nhan: "font-medium text-emerald-600" };
  }

  if (tienDo >= 50) {
    return { thanh: "bg-amber-500", nhan: "font-medium text-amber-600" };
  }

  return { thanh: "bg-destructive", nhan: "font-medium text-destructive" };
}

export function dinhDangGiaTriTienDo(giaTri: number) {
  if (!Number.isFinite(giaTri)) return "—";
  if (Math.abs(giaTri) >= 1_000_000) return giaTri.toExponential(2).replace(".", ",");
  return new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 }).format(giaTri);
}
