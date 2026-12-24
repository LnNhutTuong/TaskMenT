import { BuocQuyTrinhType, ChuyenBuocType, QuyTrinhType, SuaBuocBody, SuaQuyTrinhBody, TaoBuocBody, TaoChuyenBuocBody } from "@/features/quy-trinh/type/quy-trinh.types";
import { clientApi } from "@/lib/axios/client"

export const quyTrinhApi = {
    getMau: async () => {
        const {data} = await clientApi.get<QuyTrinhType>('/quy-trinh/mau');
        return data;
    },

    getTheoBoPhan: async (boPhanId: string) => {
        const {data} = await clientApi.get<QuyTrinhType>("/quy-trinh", {params: { boPhanId }});
        return data;
    },

    getChiTiet: async (quyTrinhId: string) => {
        const {data} = await clientApi.get<QuyTrinhType>(`/quy-trinh/${quyTrinhId}`);
        return data;
    },

    khoiTaoChoBoPhan: async (boPhanId: string) => {
        const {data} = await  clientApi.post<QuyTrinhType>(`/quy-trinh/bo-phan/${boPhanId}/khoi-tao`);
        return data;
    },

    suaQuyTrinh: async (quyTrinhId: string, body: SuaQuyTrinhBody) => {
        const {data} = await clientApi.patch<QuyTrinhType>(`/quy-trinh/${quyTrinhId}`, body);
        return data;
    },

    themBuoc: async (quyTrinhid: string, body: TaoBuocBody) => {
        const {data} = await clientApi.post<BuocQuyTrinhType>(`/quy-trinh/${quyTrinhid}/buoc`, body);
        return data
    },

    suaBuoc: async (quyTrinhId: string, buocId: string, body: SuaBuocBody) => {
        const {data} = await clientApi.patch<BuocQuyTrinhType>(`/quy-trinh/${quyTrinhId}/buoc/${buocId}`, body);
        return data
    },

    xoaBuoc: async (quyTrinhId: string, buocId: string) => {
        const {data} = await clientApi.delete(`/quy-trinh/${quyTrinhId}/buoc/${buocId}`);
        return data;
    },

    themChuyenBuoc: async (quyTrinhId: string, body: TaoChuyenBuocBody) => {
        const {data} = await clientApi.post<ChuyenBuocType>(`/quy-trinh/${quyTrinhId}/chuyen-buoc`, body);
        return data
    },

    xoaChuyenBuoc: async (quyTrinhId: string, chuyenBuocId: string) => {
        const {data} = await clientApi.delete(`/quy-trinh/${quyTrinhId}/chuyen-buoc/${chuyenBuocId}`);
        return data
    }

    

}
