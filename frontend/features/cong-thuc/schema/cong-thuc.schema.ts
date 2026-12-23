
import { z } from 'zod';

export const congThucSchema = z.object({
  boPhanId: z
    .string()
    .min(1, 'Vui lòng chọn bộ phận'),

  ten: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên công thức'),

  bieuThuc: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập biểu thức'),

  bieuThucToiDa: z
    .string()
    .trim()
    .optional(),

  moTa: z
    .string()
    .optional(),

  capApDung: z.enum(
    ['NHIEM_VU', 'KY'],
    { message: 'Vui lòng chọn cấp áp dụng' },
  ),
});

export type CongThucFormData = z.infer<typeof congThucSchema>;


export const chuyenDoiCongThucPayload = (
  data: CongThucFormData,
): CongThucFormData => ({
  ...data,
  bieuThucToiDa: data.bieuThucToiDa?.trim() || undefined,
});
