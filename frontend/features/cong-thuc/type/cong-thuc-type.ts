export const CapApDungCongThuc = {
  NHIEM_VU: 'NHIEM_VU',
  KY: 'KY'
} as const

export type CapApDungCongThuc = (typeof CapApDungCongThuc)[keyof typeof CapApDungCongThuc]

export type CongThucType = {
    id: string,
    boPhanId: string, 
    ten: string, 
    bieuThuc: string, 
    bieuThucToiDa: string | null, 
    moTa: string | null, 
    phienBan: number, 
    capApDung: CapApDungCongThuc, 
    createdAt: string, 
    updatedAt: string, 
    boPhan: { 
        id: string; 
        ma: string; 
        ten: string 
    }, 
    _count?: { 
        nhiemVu: number; 
        cauHinhKy: number 
    }
}

export type QueryCongThucType = {
    boPhanId?: string; 
    capApDung?: CapApDungCongThuc; 
    tuKhoa?: string 
}

export type KetQuaQueryCongThucType = {
    data: CongThucType[],
    count: number
}

export type TaoCongThucType = {
    boPhanId: string; 
    ten: string; 
    bieuThuc: string; 
    bieuThucToiDa?: string; 
    moTa?: string; 
    capApDung?: CapApDungCongThuc 
}

export type SuaCongThucType = Partial<Omit<TaoCongThucType, 'boPhanId' | 'bieuThucToiDa'>> & { bieuThucToiDa?: string | null }