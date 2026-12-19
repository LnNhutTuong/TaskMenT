import { QueryVanBanType, SuaVanBanBody, TaoVanBanBody } from "@/features/van-ban/type/van-ban.type";
import { VanBanApi } from "@/services/van-ban.service";
import { layThongBaoLoi } from "@/utils/lay-thong-bao";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const useDsVanBan = (params: QueryVanBanType) => {
    return useQuery({
        queryKey: ["van-ban", params],
        placeholderData: keepPreviousData,
        queryFn: () => VanBanApi.getDs(params)
    })
}

export const useTaiVanBan = () => {

    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoVanBanBody) => VanBanApi.taoVanBan(body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["van-ban"] });
            toast.success("Tải văn bản lên thành công",
                { description: new Date().toLocaleString(), }
            );
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), });
        }

    })
}

export const useSuaVanBan = (vanBanId: string | null) => {
    const queryClient = useQueryClient();


    return useMutation({
        mutationFn: (body: SuaVanBanBody) => VanBanApi.suaVanBan(vanBanId as string, body),

        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: ["van-ban"]});

            toast.success("Cập nhật văn bản thành công",
                {description: new Date().toLocaleString()}
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), });
        }
    })
}
