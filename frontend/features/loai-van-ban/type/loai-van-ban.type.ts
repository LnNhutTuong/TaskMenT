export type LoaiVanBanType = {
    id: string,
    ma: string,
    ten: string,
    moTa: string | null,
    thuTu: number,
    dangDung: boolean
}

// ==========create
export type TaoLoaiVanBanBody = {
    ma: string,
    ten: string,
    moTa?: string,
    thuTu: number,
};

export type TaoLoaiVanBanResponse = LoaiVanBanType;

// ==========update
export type SuaLoaiVanBanBody = Partial<Omit<TaoLoaiVanBanBody, 'ma'>> & {
    dangDung?: boolean
}

export type SuaLoaiVanBanResponse = LoaiVanBanType;



