export const DinhDangFile = {
    PDF: ['application/pdf'],
    IMAGE: ['image/jpeg', 'image/png', 'image/webp'],
    WORD: ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    EXCEL: ['application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
} as const;

export const MIME_CHO_PHEP: string[] = Object.values(DinhDangFile).flat()

export const LoaiThuMucLuuTru = {
    VAN_BAN: "Văn bản",
    MINH_CHUNG: "Minh chứng",
    KHAC: "Khác"
} as const

export const Loai_Thu_Muc_Luu_Tru: string[] = Object.keys(LoaiThuMucLuuTru)

// export const LoaiVanBanRegex = /^[a-z0-9_-]+$/;