import { z } from 'zod';

export const suaQuyTrinhSchema = z.object({
  ten: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tên quy trình'),

  moTa: z.string().optional(),
});

export const buocQuyTrinhSchema = z.object({
  ten: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mã bước quy trình')
    .regex(
      /^[A-Z][A-Z0-9_]*$/,
      'Chỉ dùng chữ IN HOA, số, gạch dưới và bắt đầu bằng chữ cái',
    ),

  nhan: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập nhãn hiển thị'),

  laBuocDau: z.boolean().optional(),

  laBuocCuoi: z.boolean().optional(),

  mau: z.string().optional(),

  thuTu: z.number({ message: "Vui lòng nhập thứ tự" }).int("Thứ tự phải là số nguyên").min(0, "Thứ tự không được âm").optional(),
});

export const chuyenBuocSchema = z
  .object({
    tuBuocId: z
      .string()
      .min(1, 'Vui lòng chọn bước nguồn'),

    denBuocId: z
      .string()
      .min(1, 'Vui lòng chọn bước đích'),

    nhan: z.string().optional(),
  })
  .refine(
    (d) => d.tuBuocId !== d.denBuocId,
    {
      message: 'Bước nguồn và bước đích không được trùng nhau',
      path: ['denBuocId'],
    },
  );

export type SuaQuyTrinhFormValues = z.infer<
  typeof suaQuyTrinhSchema
>;

export type BuocQuyTrinhFormValues = z.infer<
  typeof buocQuyTrinhSchema
>;

export type ChuyenBuocFormValues = z.infer<
  typeof chuyenBuocSchema
>;