import { TepTinType } from "@/features/van-ban/type/van-ban.type"
import { clientApi } from "@/lib/axios/client"

export const tepTinApi = {
    taiLen: async (file: File, loaiVanBanMa: string) => {
        const form = new FormData()
        form.append('file', file)
        form.append('loaiThuMuc', "VAN_BAN")
        form.append('loaiVanBan', loaiVanBanMa)

        const {data} = await clientApi.post<TepTinType>("/tep-tin", form);
        return data;
    }
}