import z from "zod";

export const loaiVanBanSchema = z.object({
    ma: z.string().trim().min(3, "Mã tối thiểu 3 ký tự").max(30, "Mã tối đa 30 ký tự").regex(/^[A-Z0-9_]+$/, "Mã chỉ gồm chữ hoa, số, _"),
    ten: z.string().trim().min(3, "Tên tối thiểu 3 ký tự").max(200, "Tên tối đa 200 ký tự"),
    moTa: z.string().optional(),
    thuTu: z.int().optional(),
})

export type loaiVanBanForm = z.infer<typeof loaiVanBanSchema>