import { z } from 'zod'
import { MucUuTien } from '../type/nhiem-vu.type'

export const taoNhiemVuSchema = z.object({
  tieuDe: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập tiêu đề nhiệm vụ'),

  boPhanQuanLyId: z
    .string()
    .min(1, 'Vui lòng chọn bộ phận quản lý'),

  moTa: z.string().optional(),

  moTaKpi: z.string().optional(),

  mucUuTien: z
    .nativeEnum(MucUuTien)
    .optional(),

  hanHoanThanh: z.string().optional(),

  nhiemVuChaId: z.string().optional(),

  congThucId: z.string().optional(),
})

export const suaNhiemVuSchema = taoNhiemVuSchema
  .omit({
    boPhanQuanLyId: true,
    nhiemVuChaId: true,
    hanHoanThanh: true,
    congThucId: true,
  })
  .partial()
  .extend({
    hanHoanThanh: z.string().nullable().optional(),
    congThucId: z.string().nullable().optional(),
  })

export type TaoNhiemVuFormValues = z.infer<
  typeof taoNhiemVuSchema
>

export type SuaNhiemVuFormValues = z.infer<
  typeof suaNhiemVuSchema
>

export const giaoNhiemVuSchema = z.object({
  boPhanId: z.string().min(1, 'Vui lòng chọn bộ phận'),
  nguoiDungId: z.string().min(1, 'Vui lòng chọn người thực hiện'),
});

export type GiaoNhiemVuFormValues = z.infer<typeof giaoNhiemVuSchema>;

export const lienKetKetQuaChinhSchema = z.object({
  mucTieuId: z.string().uuid('Vui lòng chọn mục tiêu chính'),
  ketQuaChinhId: z.string().uuid('Vui lòng chọn kết quả chính'),
});

export type LienKetKetQuaChinhValues = z.infer<typeof lienKetKetQuaChinhSchema>;

export const lienKetVanBanSchema = z.object({
  vanBanId: z.string().uuid('Vui lòng chọn văn bản'),
});

export type LienKetVanBanValues = z.infer<typeof lienKetVanBanSchema>;

export const nhapChiSoSchema = z.object({
  danhSach: z
    .array(
      z.object({
        chiSoId: z.string().min(1),
        giaTri: z
          .number('Vui lòng nhập số')
          .min(0, 'Giá trị không được âm'),
      }),
    )
    .min(1, 'Danh sách chỉ số không được rỗng'),
});

export type NhapChiSoFormValues = z.infer<typeof nhapChiSoSchema>;
