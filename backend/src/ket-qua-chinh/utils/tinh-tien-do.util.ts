export const tinhTienDoKetQuaChinh = (
    giaTriBatDau: number,
    giaTriHienTai: number,
    giaTriMucTieu: number
): number => {
    if (giaTriMucTieu === giaTriBatDau) {
        return 0;
    }

    let phanTram =
        ((giaTriHienTai - giaTriBatDau) /
            (giaTriMucTieu - giaTriBatDau)) * 100;

    phanTram = Math.round(phanTram * 100) / 100;

    return Math.max(0, phanTram);
};

export const tinhTienDoMucTieu = (
    dsKetQuaChinh: Array<{
        giaTriBatDau: number;
        giaTriHienTai: number;
        giaTriMucTieu: number;
    }>
): number => {
    if (!dsKetQuaChinh || dsKetQuaChinh.length === 0) {
        return 0;
    }

    const trungBinhCong =
        dsKetQuaChinh.reduce(
            (sum, item) =>
                sum +
                tinhTienDoKetQuaChinh(
                    item.giaTriBatDau,
                    item.giaTriHienTai,
                    item.giaTriMucTieu
                ),
            0
        ) / dsKetQuaChinh.length;

    return Math.round(trungBinhCong * 100) / 100;
};