import type { MucUuTien } from "@/features/nhiem-vu/type/nhiem-vu.type";

export const MAU_UU_TIEN: Record<MucUuTien, "secondary" | "warning" | "destructive"> = { THAP: "secondary", TRUNG_BINH: "secondary", CAO: "warning", KHAN_CAP: "destructive" };
export const NHAN_UU_TIEN: Record<MucUuTien, string> = { THAP: "Thấp", TRUNG_BINH: "Trung bình", CAO: "Cao", KHAN_CAP: "Khẩn cấp" };
