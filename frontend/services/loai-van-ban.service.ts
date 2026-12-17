import { LoaiVanBanType, SuaLoaiVanBanBody, TaoLoaiVanBanBody, TaoLoaiVanBanResponse, SuaLoaiVanBanResponse } from "@/features/loai-van-ban/type/loai-van-ban.type"
import { clientApi } from "@/lib/axios/client"

export const LoaiVanBanApi = {
    getDs: async (baoGomKhongDung: boolean) => {
        const {data} = await clientApi.get<LoaiVanBanType[]>('/loai-van-ban',{
            params: {baoGomKhongDung}
        })

        return data;
    },

    postThemLoaiVb: async (body: TaoLoaiVanBanBody) => {
        const {data} = await clientApi.post<TaoLoaiVanBanResponse>('/loai-van-ban', body)
        return data
    },

    patchSuaLoaiVb: async (loaiVanBanId: string, body: SuaLoaiVanBanBody) => {
        const {data} = await clientApi.patch<SuaLoaiVanBanResponse>(`/loai-van-ban/${loaiVanBanId}`, body)
        return data
    },

    deleteXoaLoaiVb: async (loaiVanBanId: string) => {
        const {data} = await clientApi.delete(`/loai-van-ban/${loaiVanBanId}`);
        return data;
    }
}