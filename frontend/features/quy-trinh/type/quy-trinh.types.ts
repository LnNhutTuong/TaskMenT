export type BuocQuyTrinhType = {
    id: string, 
    quyTrinhId: string, 
    ten: string, 
    nhan: string, 
    laBuocDau: boolean, 
    laBuocCuoi: boolean, 
    mau: string | null, 
    thuTu: number
    _count?: { 
        nhiemVuTong: number; 
        nguoiThucHien: number 
    }    
}

export type ChuyenBuocType = {
    id: string, 
    quyTrinhId: string, 
    tuBuocId: string, 
    denBuocId: string, 
    nhan: string | null
    tuBuoc: { 
        id: string; 
        ten: string; 
        nhan: string 
    }
    denBuoc: { 
        id: string; 
        ten: string; 
        nhan: string 
    }
}

export type QuyTrinhType = {
    id: string, 
    ten: string, 
    moTa: string | null, 
    boPhanId: string | null, 
    createdAt: string, 
    updatedAt: string
    boPhan: { 
        id: string; 
        ma: string; 
        ten: string } | null
    buoc: BuocQuyTrinhType[]
    chuyenBuoc: ChuyenBuocType[]
}

export type SuaQuyTrinhBody = {
    ten?: string,
    moTa?: string
}

export type TaoBuocBody = {
    ten: string,
    nhan: string,
    laBuocDau?: boolean,
    laBuocCuoi?: boolean,
    mau?: string,
    thuTu?: number
}

export type SuaBuocBody = Partial<TaoBuocBody>

export type TaoChuyenBuocBody = {
    tuBuocId: string,
    denBuocId: string,
    nhan?: string
}




  

  

  
  

  
