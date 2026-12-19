import { tepTinApi } from "@/services/tep-tin.service"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"
import { useMutation } from "@tanstack/react-query"
import { toast } from "sonner"

export const useTaiTepTin = () => {
    return useMutation({
        mutationFn: ({file, loaiVanBanMa}: {file: File, loaiVanBanMa: string}) => tepTinApi.taiLen(file, loaiVanBanMa),
        
        onSuccess: () => {
            toast.success("Tải tệp lên thành công",
                { description: new Date().toLocaleString()}
            );
        },

        onError: (error) => {
            toast.error(layThongBaoLoi(error),
                { description: new Date().toLocaleString()}
            )
        }
    })
}