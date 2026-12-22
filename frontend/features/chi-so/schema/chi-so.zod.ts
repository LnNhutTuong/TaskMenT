import z from "zod";

export const chiSoSchema = z.object({
    boPhanId: z.string().min(1, "Vui lòng chọn bộ phận"),
    khoa: z.string().trim().min(1, "Vui lòng nhập khóa của chỉ số").regex(/^[a-z][a-z0-9_]*$/, "Chỉ dùng chữ thường, số, gạch dưới và bắt đầu bằng chữ cái"),
    ten: z.string().trim().min(1, "Vui lòng nhập tên chỉ số"),
    moTa: z.string().optional(),
    donViDo: z.string().optional(),
    nhom: z.enum(["MUC_TIEU", "KET_QUA"], { message: "Vui lòng chọn nhóm chỉ số" })
});

export type ChiSoFormData = z.infer<typeof chiSoSchema>;
