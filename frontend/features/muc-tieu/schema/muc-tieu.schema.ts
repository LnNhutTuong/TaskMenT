
import { z } from "zod";

/**
 * Schema mục tiêu
 */
export const mucTieuSchema = z
  .object({
    boPhanId: z
      .string()
      .min(1, "Vui lòng chọn bộ phận"),

    tieuDe: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề mục tiêu"),

    moTa: z.string().optional(),

    ngayBatDau: z.string().optional(),

    ngayKetThuc: z.string().optional(),
  })
  .refine(
    (data) => {
      if (data.ngayBatDau && data.ngayKetThuc) {
        return (
          new Date(data.ngayKetThuc) >=
          new Date(data.ngayBatDau)
        );
      }

      return true;
    },
    {
      message: "Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu",
      path: ["ngayKetThuc"],
    },
  );

/**
 * Schema kết quả chính
 */
export const ketQuaChinhSchema = z
  .object({
    tieuDe: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập tiêu đề kết quả chính"),

    moTa: z.string().optional(),

    donViDo: z.string().optional(),

    giaTriBatDau: z.number("Vui lòng nhập giá trị bắt đầu hợp lệ"),

    giaTriMucTieu: z.number("Vui lòng nhập giá trị mục tiêu hợp lệ"),
  })
  .refine(
    (data) => data.giaTriMucTieu !== data.giaTriBatDau,
    {
      message: "Giá trị mục tiêu phải khác giá trị bắt đầu",
      path: ["giaTriMucTieu"],
    },
  );

// Types
export type MucTieuFormData = z.infer<typeof mucTieuSchema>;

export type KetQuaChinhFormData = z.infer<
  typeof ketQuaChinhSchema
>;
