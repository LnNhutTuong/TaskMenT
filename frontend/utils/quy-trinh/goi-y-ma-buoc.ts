import { boDau } from "../xu-ly-chuoi";

/**
 * Gợi ý mã bước quy trình (IN_HOA_GACH_DUOI) từ nhãn hiển thị.
 * Ví dụ: "Chưa làm" -> "CHUA_LAM"
 */
export const goiYMaBuoc = (nhan: string): string => {
  return boDau(nhan)
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
};
