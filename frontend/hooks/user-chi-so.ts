import { QueryChiSoType, SuaChiSoBody, TaoChiSoBody } from "@/features/chi-so/type/chí-so.type"
import { chiSoApi } from "@/services/chí-so.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useGetDs = (params: QueryChiSoType) => {
    return useQuery({
        queryKey: ([`chi-so`, params]),
        placeholderData: keepPreviousData,
        queryFn: () => chiSoApi.getDs(params)
    })
}

export const useChiTietChiSo = (chiSoId: string | null) => {
    return useQuery({
        queryKey: (["chi-so", "chi-tiet" ,chiSoId]),
        enabled: !!chiSoId,
        queryFn: () => chiSoApi.getChiTiet(chiSoId as string)
    })
}

export const useTaoChiSo = () => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: TaoChiSoBody) => chiSoApi.taoChiSo(body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["chi-so"] })
            toast.success("Thêm chỉ số thành công",
                {description: new Date().toLocaleString()}
            )
        }, 
        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString()}
            )
        }
    })
}


export const useSuaChiSo = (chiSoId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: SuaChiSoBody) => chiSoApi.suaChiSo(chiSoId, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["chi-so"] })
            toast.success("Cập nhật chỉ số thành công",
                {description: new Date().toLocaleString()}
            )
        }, 
        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString()}
            )
        }
    })
}

export const useXoaChiSo = (chiSoId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: () => chiSoApi.xoaChiSo(chiSoId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["chi-so"] })
            toast.success("Xóa chỉ số thành công",
                {description: new Date().toLocaleString()}
            )
        }, 
        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString()}
            )
        }
    })
}