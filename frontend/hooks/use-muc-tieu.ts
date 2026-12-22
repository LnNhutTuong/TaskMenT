import { QueryMucTieuType, SuaMucTieuBody, TaoMucTieuBody } from "@/features/muc-tieu/type/muc-tieu.type";
import { mucTieuApi } from "@/services/muc-tieu.service";
import { layThongBaoLoi } from "@/utils/lay-thong-bao";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const useDsMucTieu = (params: QueryMucTieuType) => {
    return useQuery({
        queryKey: (["muc-tieu", params]),
        placeholderData: keepPreviousData,
        queryFn: () => mucTieuApi.getDs(params)
    })
}

export const useChiTietMucTieu = (mucTieuId: string | null) => {
    return useQuery({
        queryKey: (["muc-tieu", "chi-tiet", mucTieuId]),
        enabled: !!mucTieuId,
        queryFn: () => mucTieuApi.getChiTiet(mucTieuId as string)
    })
}

export const useTaoMucTieu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoMucTieuBody) => mucTieuApi.taoMucTieu(body),

        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: ["muc-tieu"]})
            toast.success("Thêm mục tiêu thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString(), }
            )
        }
    })
}

export const useSuaMucTieu = (mucTieuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaMucTieuBody) => mucTieuApi.suaMucTieu(mucTieuId, body),
        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: ["muc-tieu"]})
            toast.success("Cập nhật mục tiêu thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString(), }
            )
        }
    })
}

export const useXoaMucTieu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (mucTieuId: string) => mucTieuApi.xoaMucTieu(mucTieuId),

        onSuccess: () => {
            queryClient.invalidateQueries({queryKey: ["muc-tieu"]})
            toast.success("Xóa mục tiêu thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                {description: new Date().toLocaleString(), }
            )
        }
    })
}