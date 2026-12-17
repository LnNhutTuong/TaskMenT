import { boPhanTreeType } from "@/features/bo-phan/type/boPhan.type";

export const lamPhang = (cay: boPhanTreeType[]): boPhanTreeType[] => {
    return cay.flatMap((nut) => [nut, ...lamPhang(nut.con ?? [])]);
}