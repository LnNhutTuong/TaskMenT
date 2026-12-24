import { SuaBuocBody, SuaQuyTrinhBody, TaoBuocBody, TaoChuyenBuocBody } from "@/features/quy-trinh/type/quy-trinh.types"
import { quyTrinhApi } from "@/services/quy-trinh.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useQuyTrinhMau = (enabled = true) => {
    return useQuery({
        queryKey: (["quy-trinh", "mau"]),
        enabled,
        queryFn: () => quyTrinhApi.getMau()
    })
}

export const useQuyTrinhBoPhan = (boPhanId: string | null) => {
    return useQuery({
        queryKey: ["quy-trinh", "bo-phan", boPhanId as string],
        enabled: !!boPhanId,
        queryFn: () => quyTrinhApi.getTheoBoPhan(boPhanId as string),
        retry: false
    })
}

export const useKhoiTaoQuyTrinh = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (boPhanId: string) => quyTrinhApi.khoiTaoChoBoPhan(boPhanId),
        
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Khởi tạo quy trình cho bộ phận thành công",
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

export const useSuaQuyTrinh = (quyTrinhId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaQuyTrinhBody) => quyTrinhApi.suaQuyTrinh(quyTrinhId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),

            toast.success("Sửa quy trình thành công",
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

export const useThemBuoc = (quyTrinhId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: TaoBuocBody) => quyTrinhApi.themBuoc(quyTrinhId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Thêm bước vào quy trình thành công",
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

export const useSuaBuoc = (quyTrinhId: string, buocId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: SuaBuocBody) => quyTrinhApi.suaBuoc(quyTrinhId, buocId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Sửa bước thành công",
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

export const useXoaBuoc = (quyTrinhId: string, buocId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: () => quyTrinhApi.xoaBuoc(quyTrinhId, buocId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Xóa bước thành công",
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

export const useThemChuyenBuoc = (quyTrinhId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: TaoChuyenBuocBody) => quyTrinhApi.themChuyenBuoc(quyTrinhId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Thêm chuyển bước thành công",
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

export const useXoaChuyenBuoc = (quyTrinhId: string, buocId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: () => quyTrinhApi.xoaChuyenBuoc(quyTrinhId, buocId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["quy-trinh"]
            }),
            toast.success("Xóa chuyển bước thành công",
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
