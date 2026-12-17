import { KetQuaVanBanQueryType, QueryVanBanType } from "@/features/van-ban/type/van-ban.type";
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
    }

}