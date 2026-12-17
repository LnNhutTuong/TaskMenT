import { QueryVanBanType } from "@/features/van-ban/type/van-ban.type";
import { VanBanApi } from "@/services/van-ban.service";
import { keepPreviousData, useQuery } from "@tanstack/react-query";

export const useDsVanBan = (params: QueryVanBanType) => {
    return useQuery({
        queryKey: ["van-ban", params],
        placeholderData: keepPreviousData,
        queryFn: () => VanBanApi.getDs(params)
    })
}
