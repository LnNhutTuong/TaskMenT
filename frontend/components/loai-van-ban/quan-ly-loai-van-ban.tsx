"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DongThongBao, DongTrong } from "@/components/ui/bang-co-dinh";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import { PhanTrang } from "@/components/ui/phan-trang";
import { TheSoLieu } from "@/components/ui/the-so-lieu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUYEN } from "@/constants/quyen";
import type { LoaiVanBanType } from "@/features/loai-van-ban/type/loai-van-ban.type";
import { usePermission } from "@/hooks/use-permission";
import { useDsLoaiVanBan, useSuaLoaiVb, useXoaLoaiVb } from "@/hooks/use-loai-van-ban";
import { useState } from "react";
import { boDau } from "@/utils/xu-ly-chuoi";
import { Plus } from "lucide-react";
import DialogLoaiVanBan from "./dialog/dialog-loai-van-ban.page";

const SO_DONG_MOI_TRANG = 10;

function LoaiVanBanRow({
    loaiVanBan,
    coQuyenQuanLy,
    onSua,
    onXoa,
}: {
    loaiVanBan: LoaiVanBanType;
    coQuyenQuanLy: boolean;
    onSua: (loaiVanBan: LoaiVanBanType) => void;
    onXoa: (loaiVanBan: LoaiVanBanType) => void;
}) {
    const sua = useSuaLoaiVb(loaiVanBan.id);
    const moDialogSua = () => onSua(loaiVanBan);

    return (
        <TableRow
            className={coQuyenQuanLy ? "h-11 cursor-pointer [&>td]:py-0" : "h-11 [&>td]:py-0"}
            tabIndex={coQuyenQuanLy ? 0 : undefined}
            aria-label={coQuyenQuanLy ? `Sửa loại văn bản ${loaiVanBan.ten}` : undefined}
            onClick={coQuyenQuanLy ? moDialogSua : undefined}
            onKeyDown={coQuyenQuanLy ? (event) => {
                if (event.target instanceof HTMLElement && event.target.closest("button")) return;
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    moDialogSua();
                }
            } : undefined}
        >
            <TableCell className="font-medium">{loaiVanBan.ma}</TableCell>
            <TableCell>{loaiVanBan.ten}</TableCell>
            <TableCell>
                <Badge variant={loaiVanBan.dangDung ? "success" : "secondary"}>
                    {loaiVanBan.dangDung ? "Đang dùng" : "Đã tắt"}
                </Badge>
            </TableCell>
            {coQuyenQuanLy && (
                <TableCell>
                    <div className="flex justify-end">
                        <HopThaoTac tieuDe={loaiVanBan.ten} thaoTac={[
                            { nhan: "Sửa", onClick: moDialogSua },
                            { nhan: loaiVanBan.dangDung ? "Tắt" : "Bật", dangXuLy: sua.isPending, onClick: () => sua.mutate({ dangDung: !loaiVanBan.dangDung }) },
                            { nhan: "Xóa", nguyHiem: true, onClick: () => onXoa(loaiVanBan) },
                        ]} />
                    </div>
                </TableCell>
            )}
        </TableRow>
    );
}

export default function QuanLyLoaiVanBan() {
    const { coQuyen } = usePermission();
    const duocQuanLy = coQuyen(QUYEN.LOAI_VAN_BAN_QUAN_LY);
    const { data, isLoading, isError, refetch } = useDsLoaiVanBan(true);
    const [loaiDangSua, setLoaiDangSua] = useState<LoaiVanBanType | null>(null);
    const [dangThem, setDangThem] = useState(false);
    const [loaiDangXoa, setLoaiDangXoa] = useState<LoaiVanBanType | null>(null);
    const [tuKhoa, setTuKhoa] = useState("");
    const [locTrangThai, setLocTrangThai] = useState("tat-ca");
    const [trangHienTai, setTrangHienTai] = useState(1);
    const xoa = useXoaLoaiVb(loaiDangXoa?.id ?? null);
    const soCot = duocQuanLy ? 4 : 3;
    const tongSo = data?.length ?? 0;
    const soDangDung = data?.filter((loaiVanBan) => loaiVanBan.dangDung).length ?? 0;
    const soDaTat = tongSo - soDangDung;
    const tuKhoaChuanHoa = boDau(tuKhoa.trim());
    const danhSachHienThi = (data ?? []).filter((loaiVanBan) => {
        const khopTuKhoa = !tuKhoaChuanHoa ||
            boDau(loaiVanBan.ma).includes(tuKhoaChuanHoa) ||
            boDau(loaiVanBan.ten).includes(tuKhoaChuanHoa);
        const khopTrangThai = locTrangThai === "tat-ca" ||
            (locTrangThai === "dang-dung" && loaiVanBan.dangDung) ||
            (locTrangThai === "da-tat" && !loaiVanBan.dangDung);

        return khopTuKhoa && khopTrangThai;
    });
    const soTrang = Math.max(1, Math.ceil(danhSachHienThi.length / SO_DONG_MOI_TRANG));
    const trangHienThi = Math.min(trangHienTai, soTrang);
    const viTriBatDau = (trangHienThi - 1) * SO_DONG_MOI_TRANG;
    const danhSachTrang = danhSachHienThi.slice(viTriBatDau, viTriBatDau + SO_DONG_MOI_TRANG);

    const dongDialogForm = (open: boolean) => {
        if (!open) {
            setDangThem(false);
            setLoaiDangSua(null);
        }
    };

    const xacNhanXoa = () => {
        xoa.mutate(undefined, { onSuccess: () => setLoaiDangXoa(null) });
    };

    return (
            <section className="flex flex-1 flex-col gap-3 p-4">
                <h1 className="text-xl font-semibold">Quản lý loại văn bản</h1>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {[
                        { nhan: "Tổng loại văn bản", moTa: "Danh mục chung", giaTri: tongSo },
                        { nhan: "Đang dùng", moTa: "Chọn được khi tải lên", giaTri: soDangDung },
                        { nhan: "Đã tắt", moTa: "Không chọn được", giaTri: soDaTat },
                    ].map((muc) => (
                        <TheSoLieu key={muc.nhan} {...muc} isLoading={isLoading} />
                    ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Input
                        aria-label="Tìm theo mã hoặc tên loại văn bản"
                        placeholder="Tìm theo mã hoặc tên..."
                        value={tuKhoa}
                        onChange={(event) => {
                            setTuKhoa(event.target.value);
                            setTrangHienTai(1);
                        }}
                        className="min-w-48 flex-1"
                    />
                    <label className="sr-only" htmlFor="loc-trang-thai">Lọc theo trạng thái</label>
                    <Select
                        id="loc-trang-thai"
                        value={locTrangThai}
                        onChange={(event) => {
                            setLocTrangThai(event.target.value);
                            setTrangHienTai(1);
                        }}
                        className="w-52 shrink-0"
                    >
                        <option value="tat-ca">Tất cả trạng thái</option>
                        <option value="dang-dung">Đang dùng</option>
                        <option value="da-tat">Đã tắt</option>
                    </Select>
                    {duocQuanLy && <Button className="sm:ml-auto" variant="default" size="lg" onClick={() => setDangThem(true)}><Plus/>Thêm loại văn bản</Button>}
                </div>

                <div className="overflow-x-auto rounded-lg border border-border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Mã</TableHead>
                                <TableHead>Tên</TableHead>
                                <TableHead>Trạng thái</TableHead>
                                {duocQuanLy && <TableHead className="text-right">Thao tác</TableHead>}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => (
                                    <TableRow key={index} className="h-11" aria-label="Đang tải loại văn bản">
                                        {Array.from({ length: soCot }, (_, cot) => <TableCell key={cot} className="py-0"><Skeleton className="h-4 w-24" /></TableCell>)}
                                    </TableRow>
                                ))
                            ) : isError ? (
                                <DongThongBao soCot={soCot}>
                                    <div className="space-y-3">
                                        <p>Đã xảy ra lỗi khi tải danh sách loại văn bản.</p>
                                        <Button variant="outline" onClick={() => refetch()}>Thử lại</Button>
                                    </div>
                                </DongThongBao>
                            ) : !danhSachHienThi.length ? (
                                <DongThongBao soCot={soCot}>
                                    {data?.length ? "Không tìm thấy loại văn bản phù hợp." : "Chưa có loại văn bản nào."}
                                </DongThongBao>
                            ) : (
                            <>
                                {danhSachTrang.map((loaiVanBan) => (
                                    <LoaiVanBanRow
                                        key={loaiVanBan.id}
                                        loaiVanBan={loaiVanBan}
                                        coQuyenQuanLy={duocQuanLy}
                                        onSua={setLoaiDangSua}
                                        onXoa={setLoaiDangXoa}
                                    />
                                ))}
                                <DongTrong soDong={SO_DONG_MOI_TRANG - danhSachTrang.length} soCot={soCot} />
                            </>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PhanTrang moTa={`${danhSachHienThi.length} loại văn bản`} trang={trangHienThi} soTrang={soTrang} onDoiTrang={setTrangHienTai} />

                <DialogLoaiVanBan
                    open={dangThem || !!loaiDangSua}
                    onOpenChange={dongDialogForm}
                    loaiVanBan={loaiDangSua}
                    cacMaDaCo={data?.map((loaiVanBan) => loaiVanBan.ma) ?? []}
                />

                <Dialog open={!!loaiDangXoa} onOpenChange={(open) => !open && setLoaiDangXoa(null)}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Xóa loại văn bản</DialogTitle>
                            <DialogDescription>
                                Bạn có chắc muốn xóa loại văn bản “{loaiDangXoa?.ten}”? Thao tác này không thể hoàn tác.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setLoaiDangXoa(null)}>Hủy</Button>
                            <Button type="button" variant="destructive" disabled={xoa.isPending} onClick={xacNhanXoa}>
                                {xoa.isPending ? "Đang xử lý..." : "Xóa"}
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </section>
    );
}
