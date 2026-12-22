"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
            className={coQuyenQuanLy ? "cursor-pointer" : undefined}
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
                <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={(event) => { event.stopPropagation(); moDialogSua(); }}>Sửa</Button>
                        <Button
                            variant={loaiVanBan.dangDung ? "warning" : "default"}
                            size="sm"
                            disabled={sua.isPending}
                            onClick={(event) => {
                                event.stopPropagation();
                                sua.mutate({ dangDung: !loaiVanBan.dangDung });
                            }}
                        >
                            {loaiVanBan.dangDung ? "Tắt" : "Bật"}
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={(event) => {
                                event.stopPropagation();
                                onXoa(loaiVanBan);
                            }}
                        >
                            Xóa
                        </Button>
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
            <section className="flex min-h-full flex-col gap-4 p-4">
                <h1 className="text-lg font-semibold">Quản lý loại văn bản</h1>

                <div className="grid gap-3 sm:grid-cols-3">
                    {[
                        { nhan: "Tổng loại văn bản", giaTri: tongSo },
                        { nhan: "Đang dùng", giaTri: soDangDung },
                        { nhan: "Đã tắt", giaTri: soDaTat },
                    ].map((muc) => (
                        <Card key={muc.nhan} className="p-4">
                            <p className="text-sm text-muted-foreground">{muc.nhan}</p>
                            {isLoading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{muc.giaTri}</p>}
                        </Card>
                    ))}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Input
                        aria-label="Tìm theo mã hoặc tên loại văn bản"
                        placeholder="Tìm theo mã hoặc tên..."
                        value={tuKhoa}
                        onChange={(event) => {
                            setTuKhoa(event.target.value);
                            setTrangHienTai(1);
                        }}
                        className="border-input bg-background text-foreground sm:max-w-sm"
                    />
                    <label className="sr-only" htmlFor="loc-trang-thai">Lọc theo trạng thái</label>
                    <Select
                        id="loc-trang-thai"
                        value={locTrangThai}
                        onChange={(event) => {
                            setLocTrangThai(event.target.value);
                            setTrangHienTai(1);
                        }}
                        className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                    >
                        <option value="tat-ca">Tất cả trạng thái</option>
                        <option value="dang-dung">Đang dùng</option>
                        <option value="da-tat">Đã tắt</option>
                    </Select>
                    {duocQuanLy && <Button className="sm:ml-auto" variant="create" onClick={() => setDangThem(true)}><Plus/>Thêm loại văn bản</Button>}
                </div>

                <div className="overflow-x-auto">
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
                                Array.from({ length: 5 }, (_, index) => (
                                    <TableRow key={index} aria-label="Đang tải loại văn bản">
                                        <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                        {duocQuanLy && <TableCell><Skeleton className="ml-auto h-8 w-40" /></TableCell>}
                                    </TableRow>
                                ))
                            ) : isError ? (
                                <TableRow>
                                    <TableCell colSpan={soCot} className="py-8 text-center">
                                        <div className="space-y-3 text-sm text-muted-foreground">
                                            <p>Đã xảy ra lỗi khi tải danh sách loại văn bản.</p>
                                            <Button variant="outline" onClick={() => refetch()}>Thử lại</Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : !danhSachHienThi.length ? (
                                <TableRow>
                                    <TableCell colSpan={soCot} className="py-8 text-center text-sm text-muted-foreground">
                                        {data?.length ? "Không tìm thấy loại văn bản phù hợp." : "Chưa có loại văn bản nào."}
                                    </TableCell>
                                </TableRow>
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
                                {Array.from({ length: SO_DONG_MOI_TRANG - danhSachTrang.length }, (_, index) => (
                                    <TableRow key={`dong-trong-${index}`} aria-hidden="true" className="border-0 hover:bg-transparent">
                                        {Array.from({ length: soCot }, (_, cot) => (
                                            <TableCell key={cot} className="h-11 p-0" />
                                        ))}
                                    </TableRow>
                                ))}
                            </>
                            )}
                        </TableBody>
                    </Table>
                </div>

                {!isLoading && !isError && danhSachHienThi.length > 0 && (
                    <div className="flex flex-col gap-3 border-t pt-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                        <p>
                            Hiển thị {viTriBatDau + 1}–{Math.min(viTriBatDau + SO_DONG_MOI_TRANG, danhSachHienThi.length)} trên {danhSachHienThi.length} loại văn bản
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={trangHienThi === 1}
                                onClick={() => setTrangHienTai(trangHienThi - 1)}
                            >
                                Trước
                            </Button>
                            <span className="min-w-20 text-center">Trang {trangHienThi} / {soTrang}</span>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={trangHienThi === soTrang}
                                onClick={() => setTrangHienTai(trangHienThi + 1)}
                            >
                                Sau
                            </Button>
                        </div>
                    </div>
                )}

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
