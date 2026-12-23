import { CongThucType, KetQuaQueryCongThucType, QueryCongThucType, SuaCongThucType, TaoCongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import { clientApi } from "@/lib/axios/client";


export const congThucApi = {
    getDs: async (params: QueryCongThucType) => {
        const {data} = await clientApi.get<KetQuaQueryCongThucType>(`/cong-thuc`, {params})
        return data
    },

    getChiTiet: async (congThucId: string) => {
        const {data} = await clientApi.get<CongThucType>(`/cong-thuc/${congThucId}`);
        return data
    },

    taoCongThuc: async (body: TaoCongThucType) => {
        const {data} = await clientApi.post<CongThucType>(`/cong-thuc`, body);
        return data
    },

    suaCongThuc: async (body:SuaCongThucType, congThucId: string) => {
        const {data} = await clientApi.patch<CongThucType>(`/cong-thuc/${congThucId}`, body);
        return data
    },

    xoaCongThuc: async (congThucId: string) => {
        const {data} = await clientApi.delete(`/cong-thuc/${congThucId}`)
        return data
    }
}