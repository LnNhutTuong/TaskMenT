import { NhomChiSo } from "@/features/chi-so/type/chí-so.type"
import { KetQuaChinhType } from "@/features/muc-tieu/type/muc-tieu.type"
import { VanBanType } from "@/features/van-ban/type/van-ban.type"

export const MucUuTien = {
  THAP: 'THAP',
  TRUNG_BINH: 'TRUNG_BINH',
  CAO: 'CAO',
  KHAN_CAP: 'KHAN_CAP',
} as const

export type MucUuTien =
  (typeof MucUuTien)[keyof typeof MucUuTien]

export const NguonTaoNhiemVu = {
  TU_DANG_KY: 'TU_DANG_KY',
  DUOC_GIAO: 'DUOC_GIAO',
} as const

export type NguonTaoNhiemVu =
  (typeof NguonTaoNhiemVu)[keyof typeof NguonTaoNhiemVu]

// ========================================
// TYPE CƠ BẢN
// ========================================

export type NhiemVuCoBan = {
  id: string
  ma: string
  tieuDe: string
  moTa: string | null
  mucUuTien: MucUuTien
  hanHoanThanh: string | null
  nguonTao: NguonTaoNhiemVu
  moTaKpi: string | null
  thongTinThem: Record<string, unknown> | null

  boPhanQuanLyId: string
  deTaiId: string | null
  nhiemVuChaId: string | null
  nguoiTaoId: string
  congThucId: string | null
  buocQuyTrinhId: string

  coHieuLuc: boolean

  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export type NhiemVuTomTat = {
  id: string
  ma: string
  tieuDe: string
}

// ========================================
// RESPONSE DANH SÁCH
// ========================================

export type NhiemVuType = NhiemVuCoBan & {
  boPhanQuanLy: {
    id: string
    ten: string
  } | null

  buocQuyTrinh: {
    id: string
    ten: string
    mau: string | null
    laBuocCuoi: boolean
  } | null

  nguoiThucHien: { 
    nguoiDungId: string; 
    buocQuyTrinh: { 
      id: string; ten: string; mau: string | null; laBuocCuoi: boolean 
    } | null 
  }[]
}

// ========================================
// RESPONSE CHI TIẾT
// ========================================

export type NhiemVuChiTietType = NhiemVuCoBan & {
  boPhanQuanLy: {
    id: string
    ma: string
    ten: string
  } | null

  nguoiTao: {
    id: string
    ten: string
  } | null

  congThuc: {
    id: string
    ten: string
    bieuThuc: string
  } | null

  buocQuyTrinh: {
    id: string
    ten: string
    laBuocDau: boolean
    laBuocCuoi: boolean,
    mau: string | null
  } | null

  nhiemVuCha: NhiemVuTomTat | null

  nhiemVuCon: NhiemVuTomTat[]

  nguoiThucHien: NhiemVuNguoiThucHienType[]

  ketQuaChinh: KetQuaChinhLienKetType[]

  vanBan: VanBanLienKetType[]

  // Chỉ số có trong công thức của nhiệm vụ
  chiSo: ChiSoNhapType[]
  duocNhapMucTieu: boolean
}

export type ChiSoNhapType = {
  id: string
  khoa: string
  ten: string
  donViDo: string | null
  nhom: NhomChiSo
}

// ========================================
// REQUEST BODY
// ========================================

export type TaoNhiemVuBody = {
  tieuDe: string
  boPhanQuanLyId: string

  moTa?: string
  moTaKpi?: string
  mucUuTien?: MucUuTien
  hanHoanThanh?: string
  thongTinThem?: Record<string, unknown>

  nhiemVuChaId?: string
  congThucId?: string
}

export type SuaNhiemVuBody = Omit<
  Partial<TaoNhiemVuBody>,
  | 'boPhanQuanLyId'
  | 'nhiemVuChaId'
  | 'moTa'
  | 'moTaKpi'
  | 'hanHoanThanh'
  | 'congThucId'
> & {
  moTa?: string | null
  moTaKpi?: string | null
  hanHoanThanh?: string | null
  congThucId?: string | null
  coHieuLuc?: boolean
}

// ========================================
// QUERY
// ========================================

export type QueryNhiemVuType = {
  boPhanQuanLyId?: string
  cuaToi?: boolean
  nhiemVuChaId?: string
  mucUuTien?: MucUuTien
  tuKhoa?: string

  page?: number
  limit?: number
}

// ========================================
// RESPONSE PHÂN TRANG
// ========================================

export type KetQuaQueryNhiemVuType = {
  data: NhiemVuType[]
  count: number
  page: number
  limit: number
  totalPages: number
}


export type NhiemVuNguoiThucHienType = {
  nguoiDung: {
    id: string
    ten: string
    email: string
  }
  boPhan: {
    id: string
    ma: string
    ten: string
  }
  buocQuyTrinh: {
    id: string
    ten: string
    mau: string | null
    laBuocDau: boolean
    laBuocCuoi: boolean
  } | null
  nguoiGiao: {
    id: string
    ten: string
  } | null
  ngayGiao: string
  ngayHoanThanh: string | null
  giaTriChiSo: { 
    giaTri: number; 
    chiSo: { 
      khoa: string; 
      ten: string; 
      nhom: NhomChiSo } }[]
  duocNhapKetQua: boolean
}

export type GiaoNhiemVuBody = {
  nguoiDungId: string,
  boPhanId: string,
}

export type DoiTrangThaiCaNhanBody = {
  buocQuyTrinhId: string
}

export type NhapChiSoBody = { 
  danhSach: { 
    chiSoId: string; 
    giaTri: number 
  }[] 
}

// ========================================
// KR
// ========================================
export type KetQuaChinhLienKetType = Pick< KetQuaChinhType,
  "id" | "tieuDe" | "giaTriHienTai" | "giaTriMucTieu"
> & { donViDo: string | null }

export type VanBanLienKetType = Pick<VanBanType,
  "id" | "soHieu" | "trichYeu" | "ngayBanHanh" | "trangThai"
>

export type LienKetKetQuaChinhBody = { 
  ketQuaChinhId: string 
}

export type LienKetVanBanBody = { 
  vanBanId: string 
}

export type NhiemVuKetQuaChinhType = LienKetKetQuaChinhBody & {
  nhiemVuId: string 
}

export type VanBanNhiemVuType = LienKetVanBanBody & { 
  nhiemVuId: string 
}