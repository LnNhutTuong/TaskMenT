import { QueryCongThucType, SuaCongThucType, TaoCongThucType } from "@/features/cong-thuc/type/cong-thuc-type"
import { congThucApi } from "@/services/cong-thuc.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useDsCongThuc = (params: QueryCongThucType) => {
    return useQuery({
        queryKey: ["cong-thuc", params],
        placeholderData: keepPreviousData,
        queryFn: () => congThucApi.getDs(params)
    })
}

export const useChiTietCongThuc = (congThucId: string | null) => {
    return useQuery({
        queryKey: (["cong-thuc", "chi-tiet", congThucId as string]),
        enabled: !!congThucId,
        queryFn: () => congThucApi.getChiTiet(congThucId as string)
    })
}

export const useTaoCongThuc = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoCongThucType) => congThucApi.taoCongThuc(body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Tạo công thức thành công",
                {description: new Date().toLocaleString()}
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
            {description: new Date().toLocaleString()})
        }
    })
}

export const useSuaCongThuc = (congThucId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaCongThucType) => congThucApi.suaCongThuc(body, congThucId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Sửa công thức thành công",
            {description: new Date().toLocaleString()})
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
            {description: new Date().toLocaleString()})
        }
    })
}

export const useXoaCongThuc = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (congThucId: string) => congThucApi.xoaCongThuc(congThucId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Xóa công thức thành công",
            {description: new Date().toLocaleString()})
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
            {description: new Date().toLocaleString()})
        }
    })
}