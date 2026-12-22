import { KetQuaMucTieuQueryType, MucTieuType, MucTieuTypeFindOne, QueryMucTieuType, SuaMucTieuBody, TaoMucTieuBody } from "@/features/muc-tieu/type/muc-tieu.type";
import { clientApi } from "@/lib/axios/client";

export const mucTieuApi = {
    getDs: async (params: QueryMucTieuType) => {
        const {data} = await clientApi.get<KetQuaMucTieuQueryType>("/muc-tieu", {params})
        return data;
    },

    getChiTiet: async (mucTieuId: string) => {
        const {data} = await clientApi.get<MucTieuTypeFindOne>(`/muc-tieu/${mucTieuId}`)
        return data
    },

    taoMucTieu: async (body: TaoMucTieuBody) => {
        const {data} = await clientApi.post<MucTieuType>("/muc-tieu", body);
        return data
    },

    suaMucTieu: async (mucTieuId: string, body: SuaMucTieuBody) => {
        const {data} = await clientApi.patch<MucTieuType>(`/muc-tieu/${mucTieuId}`, body);
        return data
    },

    xoaMucTieu: async (mucTieuId: string) => {
        const {data} = await clientApi.delete<MucTieuType>(`/muc-tieu/${mucTieuId}`)
        return data;
    }
}