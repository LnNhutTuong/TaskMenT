"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
import DialogVanBan from "@/components/van-ban/dialog/dialog-van-ban";
import { X, Plus } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

const SO_DONG_MOI_TRANG = 10;

function dinhDangNgay(ngay: string | null) {
    if (!ngay) return "—";
    const [nam, thang, ngayTrongThang] = ngay.slice(0, 10).split("-");
    return `${ngayTrongThang}/${thang}/${nam}`;
}

function HienThiTrangThai({ trangThai }: { trangThai: VanBanType["trangThai"] }) {
    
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
            className="cursor-pointer"
            tabIndex={0}
            onClick={xuLyClickDong}
            onKeyDown={xuLyPhimDong}
            aria-label={`Mở văn bản ${vanBan.soHieu ?? vanBan.trichYeu}`}
        >
            <TableCell className="font-medium">{vanBan.soHieu || "—"}</TableCell>
            <TableCell className="min-w-64 max-w-md whitespace-normal">{vanBan.trichYeu}</TableCell>
            <TableCell>{vanBan.loaiVanBan.ten}</TableCell>
            <TableCell>{vanBan.coQuanBanHanh || "—"}</TableCell>
            <TableCell>{vanBan.boPhanQuanLy?.ten ?? "—"}</TableCell>
            <TableCell>{dinhDangNgay(vanBan.ngayBanHanh)}</TableCell>
            <TableCell>
                <div className="flex flex-col items-start gap-1">
                    <HienThiTrangThai trangThai={vanBan.trangThai} />
                    {hienNgayAn && vanBan.anLuc && (
                        <span className="text-xs text-muted-foreground tabular-nums">
                            Ẩn: {dinhDangNgay(vanBan.anLuc)}
                        </span>
                    )}
                </div>
            </TableCell>
            {hienCotThaoTac && (
                <TableCell className="text-right">
                    {coQuyenSua && (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(event) => {
                                event.stopPropagation();
                                onSua?.(vanBan);
                            }}
                        >
                            Chỉnh sửa
                        </Button>
                    )}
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
    const soCot = coQuyenXemVanBanAn ? 8 : 7;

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
        <section className="flex min-h-full flex-col gap-4 p-4">
            <h1 className="text-lg font-semibold">Quản lý văn bản</h1>

            <div className={`grid gap-3 sm:grid-cols-2 ${coQuyenXemVanBanAn ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
                {[
                    { nhan: "Tổng văn bản", giaTri: (data?.countHieuLuc ?? 0) + (data?.countHetHieuLuc ?? 0) + (data?.countAn ?? 0) },
                    { nhan: "Còn hiệu lực", giaTri: data?.countHieuLuc ?? 0 },
                    { nhan: "Hết hiệu lực", giaTri: data?.countHetHieuLuc ?? 0 },
                    ...(coQuyenXemVanBanAn ? [{ nhan: "Đã ẩn", giaTri: data?.countAn ?? 0 }] : []),
                ].map((muc) => (
                    <Card key={muc.nhan} className="p-4">
                        <p className="text-sm text-muted-foreground">{muc.nhan}</p>
                        {isLoading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{muc.giaTri}</p>}
                    </Card>
                ))}
            </div>

            <div className="flex justify-between">
                <Button type="button" variant="outline" onClick={datLaiBoLoc}>Đặt lại bộ lọc</Button>
                
                {coQuyen(QUYEN.VAN_BAN_TAI_LEN) &&
                    <Button type="button" variant="create" onClick={() => setMoDialogThem(true)}><Plus/>Thêm văn bản</Button>
                }
            </div>    

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                <Input
                    aria-label="Tìm văn bản theo từ khóa"
                    placeholder="Tìm theo số hiệu hoặc trích yếu..."
                    value={tuKhoa}
                    onChange={(event) => {
                        setTuKhoa(event.target.value);
                        setParams((giaTriCu) => ({ ...giaTriCu, page: 1 }));
                    }}
                    className="border-input bg-background text-foreground placeholder:text-muted-foreground"
                />
                <Select
                    aria-label="Lọc theo loại văn bản"
                    value={params.loaiVanBanId ?? ""}
                    onChange={(event) => capNhatBoLoc({ loaiVanBanId: event.target.value || undefined })}
                    className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                >
                    <option value="">Tất cả loại văn bản</option>
                    {dangTaiLoai && <option value="" disabled>Đang tải loại văn bản...</option>}
                    {dsLoaiVanBan?.map((loai) => <option key={loai.id} value={loai.id}>{loai.ten}</option>)}
                </Select>
                <Select
                    aria-label="Lọc theo bộ phận quản lý"
                    value={params.boPhanQuanLyId ?? ""}
                    onChange={(event) => capNhatBoLoc({ boPhanQuanLyId: event.target.value || undefined })}
                    className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                >
                    <option value="">Tất cả bộ phận</option>
                    {dangTaiBoPhan && <option value="" disabled>Đang tải bộ phận...</option>}
                    {dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}
                </Select>
                <label className="flex flex-col gap-1 text-sm text-muted-foreground">
                    Trạng thái
                    <Select
                        aria-label="Lọc theo trạng thái"
                        value={params.trangThai ?? ""}
                        onChange={(event) => capNhatBoLoc({ trangThai: (event.target.value || undefined) as QueryVanBanType["trangThai"] })}
                        className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                    >
                        <option value="">Tất cả trạng thái</option>
                        <option value={TrangThaiVanBan.CON_HIEU_LUC}>Còn hiệu lực</option>
                        <option value={TrangThaiVanBan.HET_HIEU_LUC}>Hết hiệu lực</option>
                        {coQuyenXemVanBanAn && <option value={TrangThaiVanBan.DA_AN}>Đã ẩn</option>}
                    </Select>
                </label>
                <label className="flex flex-col gap-1 text-sm text-muted-foreground">
                    Từ ngày
                    <div className="relative">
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
                <label className="flex flex-col gap-1 text-sm text-muted-foreground">
                    Đến ngày
                    <div className="relative">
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
               
            </div>

            {(loiTaiLoai || loiTaiBoPhan) && (
                <div className="flex flex-wrap items-center gap-2 text-sm text-destructive">
                    <span>Không thể tải {loiTaiLoai && loiTaiBoPhan ? "các tùy chọn lọc" : loiTaiLoai ? "loại văn bản" : "bộ phận"}.</span>
                    {loiTaiLoai && <Button type="button" variant="outline" size="sm" onClick={() => taiLaiLoai()}>Tải lại loại văn bản</Button>}
                    {loiTaiBoPhan && <Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại bộ phận</Button>}
                </div>
            )}

            {coQuyenXemVanBanAn && (
                <div className="space-y-1 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                    <p>• Danh sách mặc định (“Tất cả trạng thái”) không hiển thị văn bản đã ẩn; hãy chọn lọc theo trạng thái “Đã ẩn” để xem lại.</p>
                    <p>• Văn bản ở trạng thái “Đã ẩn” quá 7 ngày sẽ bị hệ thống xóa vĩnh viễn.</p>
                </div>
            )}

            <div className="relative h-[32rem] overflow-x-auto overflow-y-hidden rounded-lg border border-border">
                <Table className="h-full">
                    <TableHeader>
                        <TableRow>
                            <TableHead>Số hiệu</TableHead>
                            <TableHead>Trích yếu</TableHead>
                            <TableHead>Loại văn bản</TableHead>
                            <TableHead>Cơ quan ban hành</TableHead>
                            <TableHead>Bộ phận quản lý</TableHead>
                            <TableHead>Ngày ban hành</TableHead>
                            <TableHead>Trạng thái</TableHead>
                            {coQuyenXemVanBanAn && <TableHead className="text-right">Thao tác</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => (
                                <TableRow key={index} aria-label="Đang tải danh sách văn bản">
                                    {Array.from({ length: soCot }, (_, cot) => <TableCell key={cot}><Skeleton className="h-4 w-24" /></TableCell>)}
                                </TableRow>
                            ))
                        ) : isError ? (
                            <>
                                <TableRow>
                                    <TableCell colSpan={soCot} className="h-24 text-center">
                                        <div className="space-y-3 text-sm text-muted-foreground">
                                            <p>Đã xảy ra lỗi khi tải danh sách văn bản.</p>
                                            <Button type="button" variant="outline" onClick={() => refetch()}>Thử lại</Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                                {Array.from({ length: SO_DONG_MOI_TRANG - 1 }, (_, index) => <TableRow key={`dong-trong-${index}`} aria-hidden="true" className="border-0 hover:bg-transparent"><TableCell colSpan={soCot} className="h-11 p-0" /></TableRow>)}
                            </>
                        ) : dsVanBan.length === 0 ? (
                            <>
                                {Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => <TableRow key={`dong-trong-${index}`} aria-hidden="true" className="border-0 hover:bg-transparent"><TableCell colSpan={soCot} className="h-11 p-0" /></TableRow>)}
                            </>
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
                                {Array.from({ length: SO_DONG_MOI_TRANG - dsVanBan.length }, (_, index) => <TableRow key={`dong-trong-${index}`} aria-hidden="true" className="border-0 hover:bg-transparent"><TableCell colSpan={soCot} className="h-11 p-0" /></TableRow>)}
                            </>
                        )}
                    </TableBody>
                </Table>
                {!isLoading && !isError && dsVanBan.length === 0 && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 top-10 flex items-center justify-center text-sm text-muted-foreground">
                        Không có văn bản.
                    </div>
                )}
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
