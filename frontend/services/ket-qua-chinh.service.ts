import { CapnhatTienDoBody, KetQuaChinhType, SuaKetQuaChinhBody, TaoKetQuaChinhBody } from "@/features/muc-tieu/type/muc-tieu.type";
import { clientApi } from "@/lib/axios/client";

export const ketQuaChinhApi = {
    getDsTheoMucTieu: async (mucTieuId: string) => {
        const {data} = await clientApi.get<KetQuaChinhType>(`/ket-qua-chinh/muc-tieu/${mucTieuId}`);
        return data
    },

    taoKetQuaChinh: async (body: TaoKetQuaChinhBody) => {
        const {data} = await clientApi.post<KetQuaChinhType>(`/ket-qua-chinh`, body);
        return data
    },

    suaKetQuaChinh: async (ketQuaChinhId: string, body: SuaKetQuaChinhBody) => {
        const {data} = await clientApi.patch<KetQuaChinhType>(`/ket-qua-chinh/${ketQuaChinhId}`, body);
        return data
    },

    xoaKetQuaChinh: async (ketQuaChinhId: string) => {
        const {data} = await clientApi.delete<KetQuaChinhType>(`/ket-qua-chinh/${ketQuaChinhId}`);
        return data
    },

    capNhatTienDo: async (ketQuaChinhId: string, body: CapnhatTienDoBody) => {
        const {data} = await clientApi.patch<KetQuaChinhType>(`/ket-qua-chinh/${ketQuaChinhId}/tien-do`, body)
        return data
    }
}