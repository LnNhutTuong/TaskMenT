"use client"
import { VanBanType } from "@/features/van-ban/type/van-ban.type"
import { QuanLyVanBan } from "./quan-ly-van-ban"
import { VanBanApi } from "@/services/van-ban.service"
import { toast } from "sonner"
import { layThongBaoLoi } from "@/utils/lay-thong-bao"

export const VanBanPage = () => {

    const handleClickVanBan = async (vanBan: VanBanType) => {
        const tab = window.open("","_blank");
        if (!tab){
            toast.error("Trình duyệt đang chặn cửa sổ mới")
            return;
        };

        try {
            const linkTai = await VanBanApi.getLinkTai(vanBan.id)
            tab.location.href = linkTai;
        } catch (error) {
            tab.close();
            toast.error(layThongBaoLoi(error));
        }
    }

    return(
        <>
            <QuanLyVanBan onClickVanBan={handleClickVanBan}/>
        </>
    )
}