import { SuaLoaiVanBanBody, TaoLoaiVanBanBody } from "@/features/loai-van-ban/type/loai-van-ban.type"
import { LoaiVanBanApi } from "@/services/loai-van-ban.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useDsLoaiVanBan = (baoGomKhongDung: boolean) => {
    return useQuery({
        queryKey: ["loai-van-ban", baoGomKhongDung],
        queryFn: () => LoaiVanBanApi.getDs(baoGomKhongDung)
    })
}

export const useTaoLoaiVb = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoLoaiVanBanBody) => LoaiVanBanApi.postThemLoaiVb(body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["loai-van-ban"] })
            toast.success("Tạo loại văn bản thành công",
                { description: new Date().toLocaleString(), }
            );
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
        { description: new Date().toLocaleString(), });
        }
    })
}

export const useSuaLoaiVb = (loaiVanBanId: string | null) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaLoaiVanBanBody) => LoaiVanBanApi.patchSuaLoaiVb(loaiVanBanId as string, body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["loai-van-ban"] })
            toast.success("Sửa loại văn bản thành công",
                { description: new Date().toLocaleString(), }
            );
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
        { description: new Date().toLocaleString(), });
        }
    })
}

export  const useXoaLoaiVb = (loaiVanBanId: string | null) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => LoaiVanBanApi.deleteXoaLoaiVb(loaiVanBanId as string),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["loai-van-ban"] })
            toast.success("Xóa loại văn bản thành công",
                { description: new Date().toLocaleString(), }
            );
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
        { description: new Date().toLocaleString(), });
        }
    })
}