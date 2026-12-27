import { DoiTrangThaiCaNhanBody, GiaoNhiemVuBody, KetQuaQueryNhiemVuType, NhiemVuChiTietType, NhiemVuType, QueryNhiemVuType, SuaNhiemVuBody, TaoNhiemVuBody } from "@/features/nhiem-vu/type/nhiem-vu.type"
import { clientApi } from "@/lib/axios/client"

export const nhiemVuApi = {
    getDs: async (params: QueryNhiemVuType) => {
        const {data} = await clientApi.get<KetQuaQueryNhiemVuType>(`/nhiem-vu`, {params});
        return data
    },

    getNhiemVuChiTiet: async (nhiemVuId: string) => {
        const {data} = await clientApi.get<NhiemVuChiTietType>(`/nhiem-vu/${nhiemVuId}`);
        return data
    },

    taoNhiemVu: async (body: TaoNhiemVuBody) => {
        const {data} = await clientApi.post<NhiemVuType>(`/nhiem-vu`, body);
        return data;
    },

    suaNhiemVu: async (nhiemVuId: string, body: SuaNhiemVuBody) => {
        const {data} = await clientApi.patch<NhiemVuType>(`/nhiem-vu/${nhiemVuId}`, body);
        return data
    },

    xoaNhiemVu: async (nhiemVuId: string) => {
        const {data} = await clientApi.delete(`/nhiem-vu/${nhiemVuId}`);
        return data;
    },

    giaoNhiemVu: async (nhiemVuId: string, body: GiaoNhiemVuBody) => {
        const {data} = await clientApi.post<NhiemVuChiTietType>(`/nhiem-vu/${nhiemVuId}/nguoi-thuc-hien`, body);
        return data;
    },

    goNguoiThucHien: async (nhiemVuId: string, nguoiDungId: string) => {
        const {data} = await clientApi.delete(`/nhiem-vu/${nhiemVuId}/nguoi-thuc-hien/${nguoiDungId}`);
        return data;
    },

    doiTrangThaiCaNhan: async (nhiemVuId: string, body: DoiTrangThaiCaNhanBody) => {
        const {data} = await clientApi.patch<NhiemVuChiTietType>(`/nhiem-vu/${nhiemVuId}/trang-thai-ca-nhan`, body);
        return data;
    },

    xacNhanHoanThanh: async (nhiemVuId: string) => {
        const {data} = await clientApi.patch<NhiemVuChiTietType>(`/nhiem-vu/${nhiemVuId}/xac-nhan-hoan-thanh`);
        return data;
    }
}