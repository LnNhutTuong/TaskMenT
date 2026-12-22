import { CapnhatTienDoBody, SuaKetQuaChinhBody, TaoKetQuaChinhBody } from "@/features/muc-tieu/type/muc-tieu.type"
import { ketQuaChinhApi } from "@/services/ket-qua-chinh.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useDsKetQuaChinh = (mucTieuId: string | null) => {
    return useQuery({
        queryKey: (["ket-qua-chinh", mucTieuId as string]),
        enabled: !!mucTieuId,
        queryFn: () => ketQuaChinhApi.getDsTheoMucTieu(mucTieuId as string),
    })
}

export const useTaoKetQuaChinh = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoKetQuaChinhBody) => ketQuaChinhApi.taoKetQuaChinh(body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["muc-tieu"] })
            queryClient.invalidateQueries({ queryKey: ["ket-qua-chinh"] })
            toast.success("Thêm kết quả chính thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), }
            )
        }
    })
}

export const useSuaKetQuaChinh = (ketQuaChinhId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaKetQuaChinhBody) => ketQuaChinhApi.suaKetQuaChinh(ketQuaChinhId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["muc-tieu"] })
            queryClient.invalidateQueries({ queryKey: ["ket-qua-chinh"] })
            toast.success("Cập nhật kết quả chính thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), }
            )
        }
    })
}

export const useXoaKetQuaChinh = (ketQuaChinhId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => ketQuaChinhApi.xoaKetQuaChinh(ketQuaChinhId),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["muc-tieu"] })
            queryClient.invalidateQueries({ queryKey: ["ket-qua-chinh"] })
            toast.success("Xóa kết quả chính thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), }
            )
        }
    })
}

export const useCapNhatTienDo = (ketQuaChinhId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: CapnhatTienDoBody) => ketQuaChinhApi.capNhatTienDo(ketQuaChinhId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["muc-tieu"] })
            queryClient.invalidateQueries({ queryKey: ["ket-qua-chinh"] })
            toast.success("Cập nhật tiến độ thành công",
                { description: new Date().toLocaleString(), }
            )
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString(), }
            )
        }
    })
}