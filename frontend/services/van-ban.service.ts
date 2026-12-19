import { KetQuaVanBanQueryType, QueryVanBanType, SuaVanBanBody, TaoVanBanBody, VanBanType } from "@/features/van-ban/type/van-ban.type";
import { clientApi } from "@/lib/axios/client";

export const VanBanApi = {
    getDs: async (params: QueryVanBanType) => {
        const { data } = await clientApi.get<KetQuaVanBanQueryType>('/van-ban', {
            params
        })

        return data;
    },

    getLinkTai: async (vanBanId: string) => {
        const { data } = await clientApi.get<{linkTai: string}>(`/van-ban/${vanBanId}/tai-ve`);

        return data.linkTai;
    },

    taoVanBan: async (body: TaoVanBanBody ) => {
        const {data} = await clientApi.post<VanBanType>('/van-ban', body);
        return data; 
    },

    suaVanBan: async (vanBanId: string, body: SuaVanBanBody) => {
        const {data} = await clientApi.patch<VanBanType>(`/van-ban/${vanBanId}`, body);
        return data;
    }
}