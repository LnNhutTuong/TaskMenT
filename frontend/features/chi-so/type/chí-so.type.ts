export const NhomChiSo = {
  MUC_TIEU: 'MUC_TIEU',
  KET_QUA: 'KET_QUA'
} as const

export type NhomChiSo = (typeof NhomChiSo)[keyof typeof NhomChiSo]

export type ChiSoType = {
    id: string,
    boPhanId: string, 
    khoa: string, 
    ten: string, 
    moTa: string | null, 
    donViDo: string | null, 
    nhom: NhomChiSo, 
    createdAt: string, 
    updatedAt: string, 
    boPhan: {
        id: string, 
        ma: string,
        ten: string 
    }, 
    _count: {
        giaTriChiSo: number 
    }
}

export type QueryChiSoType = {
    boPhanId?: string,
    nhom?: NhomChiSo,
    tuKhoa?: string
}

export type ketQuaChiSoQueryTpe = {
    data: ChiSoType[],
    count: number
}

export type TaoChiSoBody = {
    boPhanId: string,
    khoa: string,
    ten: string,
    moTa?: string,
    donViDo?: string,
    nhom: NhomChiSo
}

export type SuaChiSoBody = Partial<Omit<TaoChiSoBody, "boPhanId">>
