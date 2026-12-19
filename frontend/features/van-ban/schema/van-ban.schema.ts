
import { TrangThaiVanBan } from "@/features/van-ban/type/van-ban.type";
import { z } from "zod";

// Giới hạn dung lượng file: 4 MB
export const GIOI_HAN_UPLOAD_BYTES = 4 * 1024 * 1024;

const filePdfSchema = z
  .instanceof(File, { message: "Vui lòng chọn tệp PDF" })
  .refine(
    (file) => file.type === "application/pdf",
    { message: "Chỉ nhận tệp PDF" }
  )
  .refine(
    (file) => file.size <= GIOI_HAN_UPLOAD_BYTES,
    { message: "Tệp lớn hơn 4 MB" }
  );

const vanBanBaseSchema = z.object({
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

export const vanBanSchema = vanBanBaseSchema.extend({
  file: filePdfSchema,
});

export const trangThaiVanBanSchema = z.enum([
  TrangThaiVanBan.CON_HIEU_LUC,
  TrangThaiVanBan.HET_HIEU_LUC,
  TrangThaiVanBan.DA_AN,
]);

export const vanBanDialogSchema = vanBanBaseSchema.extend({
  file: filePdfSchema.optional(),
  trangThai: trangThaiVanBanSchema.optional(),
});

export function taoVanBanDialogSchema(isEdit: boolean) {
  return vanBanDialogSchema.superRefine((data, ctx) => {
    if (!isEdit && !data.file) {
      ctx.addIssue({
        code: "custom",
        path: ["file"],
        message: "Vui lòng chọn tệp PDF",
      });
    }

    if (isEdit && !data.trangThai) {
      ctx.addIssue({
        code: "custom",
        path: ["trangThai"],
        message: "Vui lòng chọn trạng thái",
      });
    }
  });
}

export type VanBanFormValues = z.infer<typeof vanBanSchema>;
export type VanBanDialogFormValues = z.infer<typeof vanBanDialogSchema>;
