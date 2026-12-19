
import { z } from "zod";

// Giới hạn dung lượng file: 4 MB
export const GIOI_HAN_UPLOAD_BYTES = 4 * 1024 * 1024;

export const vanBanSchema = z.object({
  file: z
    .instanceof(File, { message: "Vui lòng chọn tệp PDF" })
    .refine(
      (file) => file.type === "application/pdf",
      { message: "Chỉ nhận tệp PDF" }
    )
    .refine(
      (file) => file.size <= GIOI_HAN_UPLOAD_BYTES,
      { message: "Tệp lớn hơn 4 MB" }
    ),

  loaiVanBanId: z
    .string()
    .min(1, "Vui lòng chọn loại văn bản"),

  boPhanQuanLyId: z
    .string()
    .min(1, "Vui lòng chọn bộ phận quản lý"),

  soHieu: z
    .string(),

  trichYeu: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập trích yếu"),

  coQuanBanHanh: z
    .string(),

  ngayBanHanh: z
    .string()
    .min(1, "Vui lòng chọn ngày ban hành"),
});

export type VanBanFormValues = z.infer<typeof vanBanSchema>;
