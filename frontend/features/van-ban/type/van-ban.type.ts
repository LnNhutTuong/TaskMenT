export const TrangThaiVanBan = {
  CON_HIEU_LUC: 'CON_HIEU_LUC',
  HET_HIEU_LUC: 'HET_HIEU_LUC',
  DA_AN: 'DA_AN'
} as const

export type TrangThaiVanBan = (typeof TrangThaiVanBan)[keyof typeof TrangThaiVanBan]


export type VanBanType = {
    id: string
    soHieu: string | null,
    trichYeu: string,
    coQuanBanHanh: string | null,
    ngayBanHanh: string | null,
    trangThai: TrangThaiVanBan
    anLuc: string | null,
    loaiVanBan: { id: string, ten: string },
    boPhanQuanLy: { id: string, ten: string } | null
}

export type QueryVanBanType = {
  tuKhoa?: string,
  loaiVanBanId?: string 
  boPhanQuanLyId?: string
  trangThai?: TrangThaiVanBan
  tuNgay?: string
  denNgay?: string
  page?: number
  limit?: number
}

export type KetQuaVanBanQueryType = {
  total: number,
  countHieuLuc: number,
  countHetHieuLuc: number,
  countAn: number,
  page: number,
  limit: number,
  dsVanBan: VanBanType[]
}

export type TepTinType = {
  id: string,
  tenGoc: string,
  kichThuoc: number
}

export type TaoVanBanBody = {
  tepTinId: string,
  loaiVanBanId: string,
  boPhanQuanLyId: string,
  soHieu?: string,
  trichYeu: string,
  coQuanBanHanh?: string, 
  ngayBanHanh: string
}

export type SuaVanBanBody = Partial<Omit<TaoVanBanBody, 'tepTinId'>> & {
  trangThai?: TrangThaiVanBan
}
