import { DoiTrangThaiCaNhanBody, GiaoNhiemVuBody, LienKetKetQuaChinhBody, LienKetVanBanBody, NhapChiSoBody, QueryNhiemVuType, SuaNhiemVuBody, TaoNhiemVuBody } from "@/features/nhiem-vu/type/nhiem-vu.type"
import { nhiemVuApi } from "@/services/nhiem-vu.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useGetDs = (params: QueryNhiemVuType) => {
    return useQuery({
        queryKey: (["nhiem-vu", params]),
        placeholderData: keepPreviousData,
        queryFn: () => nhiemVuApi.getDs(params)
    })
}

export const useChiTietNhiemVu = (nhiemVuId: string | null) => {
    return useQuery({
        queryKey: (["nhiem-vu", "chi-tiet", nhiemVuId]),
        enabled: !!nhiemVuId,
        queryFn: () => nhiemVuApi.getNhiemVuChiTiet(nhiemVuId as string)
    })
}

export const useTaoNhiemVu = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: TaoNhiemVuBody) => nhiemVuApi.taoNhiemVu(body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Tạo nhiệm vụ thành công",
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

export const useSuaNhiemVu = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: SuaNhiemVuBody) => nhiemVuApi.suaNhiemVu(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Sửa nhiệm vụ thành công",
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

export const useXoaNhiemVu = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => nhiemVuApi.xoaNhiemVu(nhiemVuId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Xóa nhiệm vụ thành công",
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

export const useGiaoNhiemVu = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: GiaoNhiemVuBody) => nhiemVuApi.giaoNhiemVu(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Giao nhiệm vụ thành công",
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

export const useGoNguoiThucHien = (nhiemVuId: string, nguoiDungId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => nhiemVuApi.goNguoiThucHien(nhiemVuId, nguoiDungId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            queryClient.invalidateQueries({
                queryKey: ["cong-thuc"]
            })

            toast.success("Gỡ người thực hiện  thành công",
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

export const useDoiTrangThaiCaNhan = (nhiemVuId: string) => {
    const queryClient = useQueryClient();
    
    return useMutation({
        mutationFn: (body: DoiTrangThaiCaNhanBody) => nhiemVuApi.doiTrangThaiCaNhan(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Cập nhật trạng thái thành công",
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

export const useNhapMucTieu = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: NhapChiSoBody) => nhiemVuApi.nhapMucTieu(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Nhập mục tiêu thành công",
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

export const useNhapKetQua = (nhiemVuId: string, nguoiDungId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: NhapChiSoBody) => nhiemVuApi.nhapKetQua(nhiemVuId, nguoiDungId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Nhập kết quả thành công",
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

export const useXacNhanHoanThanh = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: () => nhiemVuApi.xacNhanHoanThanh(nhiemVuId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Xác nhận hoàn thành thành công",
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

export const useLienKetKetQuaChinh = (nhiemVuId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: LienKetKetQuaChinhBody) => nhiemVuApi.lienKetKetQuaChinh(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Liên kết kết quả chính thành công",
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

export const useGoKetQuaChinh = (nhiemVuId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (ketQuaChinhId: string) => nhiemVuApi.goLienKetKetQuaChinh(nhiemVuId, ketQuaChinhId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Gỡ kết quả chính thành công",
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

export const useLienKetVanBan = (nhiemVuId: string) => {
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: (body: LienKetVanBanBody) => nhiemVuApi.lienKetVanBan(nhiemVuId, body),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Liên kết văn bản thành công",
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

export const useGoLienKetVanBan = (nhiemVuId: string) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (vanBanId: string) => nhiemVuApi.goLienKetVanBan(nhiemVuId, vanBanId),

        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: ["nhiem-vu"]
            })
            
            toast.success("Gỡ liên kết văn bản thành công",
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
