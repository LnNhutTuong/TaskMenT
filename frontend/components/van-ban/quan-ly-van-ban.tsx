"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DongThongBao, DongTrong } from "@/components/ui/bang-co-dinh";
import { TheSoLieu } from "@/components/ui/the-so-lieu";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUYEN } from "@/constants/quyen";
import { TrangThaiVanBan, type QueryVanBanType, type VanBanType } from "@/features/van-ban/type/van-ban.type";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { useDsLoaiVanBan } from "@/hooks/use-loai-van-ban";
import { usePermission } from "@/hooks/use-permission";
import { useDsVanBan } from "@/hooks/use-van-ban";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import DialogVanBan from "@/components/van-ban/dialog/dialog-van-ban";
import { X, Plus } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

const SO_DONG_MOI_TRANG = 10;

export function dinhDangNgay(ngay: string | null) {
    if (!ngay) return "—";
    const [nam, thang, ngayTrongThang] = ngay.slice(0, 10).split("-");
    return `${ngayTrongThang}/${thang}/${nam}`;
}

export function HienThiTrangThai({ trangThai }: { trangThai: VanBanType["trangThai"] }) {
    
    const thongTin = {
        [TrangThaiVanBan.CON_HIEU_LUC]: { ten: "Còn hiệu lực", variant: "success" as const },
        [TrangThaiVanBan.HET_HIEU_LUC]: { ten: "Hết hiệu lực", variant: "secondary" as const },
        [TrangThaiVanBan.DA_AN]: { ten: "Đã ẩn", variant: "outline" as const },
    }[trangThai];

    return <Badge variant={thongTin.variant}>{thongTin.ten}</Badge>;
}

function DongVanBan({
    vanBan,
    onClickVanBan,
    hienCotThaoTac,
    coQuyenSua,
    hienNgayAn,
    onSua,
}: {
    vanBan: VanBanType;
    onClickVanBan?: (vanBan: VanBanType) => void;
    hienCotThaoTac: boolean;
    coQuyenSua: boolean;
    hienNgayAn: boolean;
    onSua?: (vanBan: VanBanType) => void;
}) {
    const xuLyClickDong = () => onClickVanBan?.(vanBan);
    const xuLyPhimDong = (event: KeyboardEvent<HTMLTableRowElement>) => {
        if (event.target instanceof HTMLElement && event.target.closest("button")) return;
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            xuLyClickDong();
        }
    };

    return (
        <TableRow
            className="h-11 cursor-pointer [&>td]:py-0"
            tabIndex={0}
            onClick={xuLyClickDong}
            onKeyDown={xuLyPhimDong}
            aria-label={`Mở văn bản ${vanBan.soHieu ?? vanBan.trichYeu}`}
        >
            <TableCell className="max-w-sm leading-tight">
                <p className="truncate font-medium" title={vanBan.trichYeu}>{vanBan.trichYeu}</p>
                <p className="truncate text-xs text-muted-foreground">{vanBan.soHieu || "Chưa có số hiệu"} · {vanBan.boPhanQuanLy?.ten ?? "—"}</p>
            </TableCell>
            <TableCell>{vanBan.loaiVanBan.ten}</TableCell>
            <TableCell>{vanBan.coQuanBanHanh || "—"}</TableCell>
            <TableCell className="tabular-nums">{dinhDangNgay(vanBan.ngayBanHanh)}</TableCell>
            <TableCell>
                <div className="flex flex-col items-start leading-tight">
                    <HienThiTrangThai trangThai={vanBan.trangThai} />
                    {hienNgayAn && vanBan.anLuc && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                            Ẩn: {dinhDangNgay(vanBan.anLuc)}
                        </span>
                    )}
                </div>
            </TableCell>
            {hienCotThaoTac && (
                <TableCell>
                    <div className="flex justify-end">
                        <HopThaoTac tieuDe={vanBan.trichYeu} thaoTac={coQuyenSua ? [{ nhan: "Chỉnh sửa", onClick: () => onSua?.(vanBan) }] : []} />
                    </div>
                </TableCell>
            )}
        </TableRow>
    );
}

type Props = {
    onClickVanBan?: (vanBan: VanBanType) => void;
}

export const QuanLyVanBan = ({ onClickVanBan }: Props) => {
    const { coQuyen, coQuyenTaiBoPhan } = usePermission();
    const coQuyenXemVanBanAn = coQuyen(QUYEN.VAN_BAN_CAP_NHAT);
    const [params, setParams] = useState<QueryVanBanType>({ limit: SO_DONG_MOI_TRANG, page: 1 });
    const [moDialogThem, setMoDialogThem] = useState(false);
    const [vanBanDangSua, setVanBanDangSua] = useState<VanBanType | null>(null);
    const [tuKhoa, setTuKhoa] = useState("");
    const tuKhoaTre = useDebounce(tuKhoa, 400);
    const paramsTruyVan = { ...params, tuKhoa: tuKhoaTre.trim() || undefined };
    const { data, isLoading, isError, refetch } = useDsVanBan(paramsTruyVan);
    const { data: dsLoaiVanBan, isLoading: dangTaiLoai, isError: loiTaiLoai, refetch: taiLaiLoai } = useDsLoaiVanBan(true);
    const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiTaiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
    const dsBoPhan = lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong);
    const soTrang = Math.max(1, Math.ceil((data?.total ?? 0) / SO_DONG_MOI_TRANG));
    const trangHienTai = Math.min(params.page ?? 1, soTrang);
    const dsVanBan = data?.dsVanBan ?? [];
    const soCot = coQuyenXemVanBanAn ? 6 : 5;

    const dongDialogVanBan = (open: boolean) => {
        if (!open) {
            setMoDialogThem(false);
            setVanBanDangSua(null);
        }
    };

    const capNhatBoLoc = (thayDoi: Partial<QueryVanBanType>) => {
        setParams((giaTriCu) => ({ ...giaTriCu, ...thayDoi, page: 1 }));
    };

    const datLaiBoLoc = () => {
        setTuKhoa("");
        setParams({ limit: SO_DONG_MOI_TRANG, page: 1 });
    };

    return (
        <section className="flex flex-1 flex-col gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h1 className="text-xl font-semibold">Quản lý văn bản</h1>
                {coQuyen(QUYEN.VAN_BAN_TAI_LEN) &&
                    <Button type="button" variant="default" size="lg" onClick={() => setMoDialogThem(true)}><Plus/>Thêm văn bản</Button>
                }
            </div>

            <div className={`grid grid-cols-2 gap-3 ${coQuyenXemVanBanAn ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
                {[
                    { nhan: "Tổng văn bản", moTa: "Tính cả đã ẩn", giaTri: (data?.countHieuLuc ?? 0) + (data?.countHetHieuLuc ?? 0) + (data?.countAn ?? 0) },
                    { nhan: "Còn hiệu lực", moTa: "Đang áp dụng", giaTri: data?.countHieuLuc ?? 0 },
                    { nhan: "Hết hiệu lực", moTa: "Chỉ để tra cứu", giaTri: data?.countHetHieuLuc ?? 0 },
                    ...(coQuyenXemVanBanAn ? [{ nhan: "Đã ẩn", moTa: "Xóa vĩnh viễn sau 7 ngày", giaTri: data?.countAn ?? 0 }] : []),
                ].map((muc) => (
                    <TheSoLieu key={muc.nhan} {...muc} isLoading={isLoading} />
                ))}
            </div>


            <div className="flex flex-wrap items-center gap-3">
                <Input
                    aria-label="Tìm văn bản theo từ khóa"
                    placeholder="Tìm theo số hiệu hoặc trích yếu..."
                    value={tuKhoa}
                    onChange={(event) => {
                        setTuKhoa(event.target.value);
                        setParams((giaTriCu) => ({ ...giaTriCu, page: 1 }));
                    }}
                    className="min-w-48 flex-1 basis-full min-[1440px]:basis-64"
                />
                <Select
                    aria-label="Lọc theo loại văn bản"
                    value={params.loaiVanBanId ?? ""}
                    onChange={(event) => capNhatBoLoc({ loaiVanBanId: event.target.value || undefined })}
                    className="w-full shrink-0 sm:w-48"
                >
                    <option value="">Tất cả loại văn bản</option>
                    {dangTaiLoai && <option value="" disabled>Đang tải loại văn bản...</option>}
                    {dsLoaiVanBan?.map((loai) => <option key={loai.id} value={loai.id}>{loai.ten}</option>)}
                </Select>
                <Select
                    aria-label="Lọc theo bộ phận quản lý"
                    value={params.boPhanQuanLyId ?? ""}
                    onChange={(event) => capNhatBoLoc({ boPhanQuanLyId: event.target.value || undefined })}
                    className="w-full shrink-0 sm:w-48"
                >
                    <option value="">Tất cả bộ phận</option>
                    {dangTaiBoPhan && <option value="" disabled>Đang tải bộ phận...</option>}
                    {dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}
                </Select>
                <Select
                        aria-label="Lọc theo trạng thái"
                        value={params.trangThai ?? ""}
                        onChange={(event) => capNhatBoLoc({ trangThai: (event.target.value || undefined) as QueryVanBanType["trangThai"] })}
                        className="w-full shrink-0 sm:w-48"
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value={TrangThaiVanBan.CON_HIEU_LUC}>Còn hiệu lực</option>
                        <option value={TrangThaiVanBan.HET_HIEU_LUC}>Hết hiệu lực</option>
                        {coQuyenXemVanBanAn && <option value={TrangThaiVanBan.DA_AN}>Đã ẩn</option>}
                    </Select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
                <label className="flex w-full items-center sm:w-64 gap-2 whitespace-nowrap text-sm text-muted-foreground">
                    Từ ngày
                    <div className="relative min-w-0 flex-1">
                        <Input
                            aria-label="Lọc từ ngày ban hành"
                            type="date"
                            value={params.tuNgay ?? ""}
                            onChange={(event) => capNhatBoLoc({ tuNgay: event.target.value || undefined })}
                            className="border-input bg-background pr-10 text-foreground"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Xóa ngày bắt đầu"
                            disabled={!params.tuNgay}
                            onClick={() => capNhatBoLoc({ tuNgay: undefined })}
                            className="absolute right-1 top-1/2 -translate-y-1/2"
                        >
                            <X />
                        </Button>
                    </div>
                </label>
                <label className="flex w-full items-center sm:w-64 gap-2 whitespace-nowrap text-sm text-muted-foreground">
                    Đến ngày
                    <div className="relative min-w-0 flex-1">
                        <Input
                            aria-label="Lọc đến ngày ban hành"
                            type="date"
                            value={params.denNgay ?? ""}
                            onChange={(event) => capNhatBoLoc({ denNgay: event.target.value || undefined })}
                            className="border-input bg-background pr-10 text-foreground"
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Xóa ngày kết thúc"
                            disabled={!params.denNgay}
                            onClick={() => capNhatBoLoc({ denNgay: undefined })}
                            className="absolute right-1 top-1/2 -translate-y-1/2"
                        >
                            <X />
                        </Button>
                    </div>
                </label>
               
                <Button type="button" variant="ghost" size="lg" onClick={datLaiBoLoc}>Đặt lại bộ lọc</Button>
            </div>

            {(loiTaiLoai || loiTaiBoPhan) && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                    <span>Không thể tải {loiTaiLoai && loiTaiBoPhan ? "các tùy chọn lọc" : loiTaiLoai ? "loại văn bản" : "bộ phận"}.</span>
                    {loiTaiLoai && <Button type="button" variant="outline" size="sm" onClick={() => taiLaiLoai()}>Tải lại loại văn bản</Button>}
                    {loiTaiBoPhan && <Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại bộ phận</Button>}
                </div>
            )}

            {coQuyenXemVanBanAn && (
                <p className="text-xs text-muted-foreground">Văn bản đã ẩn chỉ hiện khi lọc “Đã ẩn”, và bị xóa vĩnh viễn sau 7 ngày.</p>
            )}

            <div className="relative overflow-x-auto rounded-lg border border-border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Văn bản</TableHead>
                            <TableHead>Loại văn bản</TableHead>
                            <TableHead>Cơ quan ban hành</TableHead>
                            <TableHead>Ngày ban hành</TableHead>
                            <TableHead>Trạng thái</TableHead>
                            {coQuyenXemVanBanAn && <TableHead className="text-right">Thao tác</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => (
                                <TableRow key={index} className="h-11" aria-label="Đang tải danh sách văn bản">
                                    {Array.from({ length: soCot }, (_, cot) => <TableCell key={cot} className="py-0"><Skeleton className="h-4 w-24" /></TableCell>)}
                                </TableRow>
                            ))
                        ) : isError ? (
                            <DongThongBao soCot={soCot}>
                                <div className="space-y-3">
                                    <p>Đã xảy ra lỗi khi tải danh sách văn bản.</p>
                                    <Button type="button" variant="outline" onClick={() => refetch()}>Thử lại</Button>
                                </div>
                            </DongThongBao>
                        ) : dsVanBan.length === 0 ? (
                            <DongThongBao soCot={soCot}>Không có văn bản.</DongThongBao>
                        ) : (
                            <>
                                {dsVanBan.map((vanBan) => (
                                    <DongVanBan
                                        key={vanBan.id}
                                        vanBan={vanBan}
                                        onClickVanBan={onClickVanBan}
                                        hienCotThaoTac={coQuyenXemVanBanAn}
                                        coQuyenSua={coQuyenTaiBoPhan(QUYEN.VAN_BAN_CAP_NHAT, vanBan.boPhanQuanLy?.id)}
                                        hienNgayAn={params.trangThai === TrangThaiVanBan.DA_AN}
                                        onSua={setVanBanDangSua}
                                    />
                                ))}
                                <DongTrong soDong={SO_DONG_MOI_TRANG - dsVanBan.length} soCot={soCot} />
                            </>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-3 border-t pt-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <p>{data?.total ?? 0} văn bản</p>
                <div className="flex items-center gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={trangHienTai <= 1 || isLoading} onClick={() => setParams((giaTriCu) => ({ ...giaTriCu, page: trangHienTai - 1 }))}>Trước</Button>
                    <span className="min-w-24 text-center">Trang {trangHienTai} / {soTrang}</span>
                    <Button type="button" variant="outline" size="sm" disabled={trangHienTai >= soTrang || isLoading} onClick={() => setParams((giaTriCu) => ({ ...giaTriCu, page: trangHienTai + 1 }))}>Sau</Button>
                </div>
            </div>
            <DialogVanBan
                open={moDialogThem || !!vanBanDangSua}
                onOpenChange={dongDialogVanBan}
                vanBan={vanBanDangSua}
            />
        </section>
    );
};
