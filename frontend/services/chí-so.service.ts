import { QueryChiSoType, SuaChiSoBody, TaoChiSoBody } from "@/features/chi-so/type/chí-so.type";
import { clientApi } from "@/lib/axios/client";

export const chiSoApi = {
    getDs: async (params: QueryChiSoType) => {
        const {data} = await clientApi.get(`/chi-so`, {params})
        return data
    },

    getChiTiet: async (chiSoId: string) => {
        const {data} = await clientApi.get(`/chi-so/${chiSoId}`)
        return data
    },

    taoChiSo: async (body: TaoChiSoBody) => {
        const {data} = await clientApi.post(`/chi-so`, body)
        return data
    },

    suaChiSo: async (chiSoId: string, body: SuaChiSoBody) => {
        const {data} = await clientApi.patch(`/chi-so/${chiSoId}`, body)
        return data
    },

    xoaChiSo: async (chiSoId: string) => {
        await clientApi.delete(`/chi-so/${chiSoId}`)
    }
}