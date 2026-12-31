export type KetQuaChinhType = {
    id: string
    mucTieuId:string
    tieuDe:string,
    moTa:string,
    giaTriBatDau:number,
    giaTriHienTai:number,
    giaTriMucTieu: number,
    donViDo: string,
    createdAt: string,
    updatedAt: string,
    tienDo: number
} 


/** dành cho find ALL */
export type MucTieuType = {
    id: string,
    tieuDe: string,
    moTa: string,
    ngayBatDau: number,
    ngayKetThuc: number,
    boPhanId: string,
    createdAt: string,
    updatedAt: string,
    boPhan: {
        id: string;
        ten: string;
        ma: string
    }, 
    _count?: {
        ketQuaChinh: number 
    },
    tienDo: number
}

/** dành cho find ONE */
export type MucTieuTypeFindOne = MucTieuType & {
    ketQuaChinh: KetQuaChinhType[]
}

export type QueryMucTieuType = {
    boPhanId?: string; 
    tuKhoa?: string 
}

  
export type KetQuaMucTieuQueryType = { 
    data: MucTieuType[]; 
    count: number 
}

export type TaoMucTieuBody = { 
    boPhanId: string; 
    tieuDe: string; 
    moTa?: string; 
    ngayBatDau?: string; 
    ngayKetThuc?: string 
}
 
export type SuaMucTieuBody = Partial<Omit<TaoMucTieuBody, "boPhanId" | "ngayBatDau" | "ngayKetThuc">> & {
    ngayBatDau?: string | null;
    ngayKetThuc?: string | null
}

  
export type TaoKetQuaChinhBody = {
    mucTieuId: string;
    tieuDe: string;
    moTa?: string;
    giaTriBatDau?: number;
    giaTriMucTieu: number;
    donViDo?: string 
}

    
export type SuaKetQuaChinhBody = Partial<Omit<TaoKetQuaChinhBody, "mucTieuId">>

export type CapnhatTienDoBody = {
    giaTriHienTai:number
}