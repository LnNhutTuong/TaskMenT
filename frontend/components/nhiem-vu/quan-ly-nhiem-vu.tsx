"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DialogGiaoNhiemVu from "@/components/nhiem-vu/dialog/dialog-giao-nhiem-vu";
import DialogNhiemVu from "@/components/nhiem-vu/dialog/dialog-nhiem-vu";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import { MucUuTien, type NhiemVuNguoiThucHienType, type NhiemVuType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { useChiTietNhiemVu, useGetDs, useGoNguoiThucHien, useSuaNhiemVu, useXoaNhiemVu } from "@/hooks/use-nhiem-vu";
import { useGetDs as useDsChiSo } from "@/hooks/user-chi-so";
import { hienThiBieuThuc, taoChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

const SO_DONG_MOI_TRANG = 10;
const NHAN_UU_TIEN: Record<MucUuTien, string> = { THAP: "Thấp", TRUNG_BINH: "Trung bình", CAO: "Cao", KHAN_CAP: "Khẩn cấp" };

function dinhDangNgay(ngay?: string | null) {
  if (!ngay) return "—";
  const date = new Date(ngay);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("vi-VN");
}

function BangNhiemVu({ data, isLoading, isError, onThuLai, onMoChiTiet, onSua, onXoa, onAnHien, dangCapNhatId, coQuyenTaiBoPhan }: {
  data: NhiemVuType[];
  isLoading: boolean;
  isError: boolean;
  onThuLai: () => void;
  onMoChiTiet: (item: NhiemVuType) => void;
  onSua: (item: NhiemVuType) => void;
  onXoa: (item: NhiemVuType) => void;
  onAnHien: (item: NhiemVuType) => void;
  dangCapNhatId: string | null;
  coQuyenTaiBoPhan: (maQuyen: MaQuyen, boPhanId?: string) => boolean;
}) {
  const tieuDeCot = <TableHeader><TableRow><TableHead>Mã</TableHead><TableHead>Tiêu đề</TableHead><TableHead>Bộ phận</TableHead><TableHead>Ưu tiên</TableHead><TableHead>Hạn hoàn thành</TableHead><TableHead>Trạng thái</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>;
  if (isLoading) return <Table>{tieuDeCot}<TableBody>{Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => <TableRow key={index}>{Array.from({ length: 7 }, (_, cot) => <TableCell key={cot}><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  if (isError) return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center"><div className="space-y-3 text-sm text-muted-foreground"><p>Không thể tải danh sách nhiệm vụ.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></TableCell></TableRow></TableBody></Table>;
  if (!data.length) return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center text-sm text-muted-foreground">Chưa có nhiệm vụ phù hợp.</TableCell></TableRow></TableBody></Table>;
  return <Table>{tieuDeCot}<TableBody>{data.map((item) => {
    const moChiTiet = () => onMoChiTiet(item);
    const xuLyPhim = (event: KeyboardEvent<HTMLTableRowElement>) => { if (event.target instanceof HTMLElement && event.target.closest("button")) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); moChiTiet(); } };
    const coQuyenSua = coQuyenTaiBoPhan(QUYEN.NHIEM_VU_SUA, item.boPhanQuanLyId);
    const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.NHIEM_VU_XOA, item.boPhanQuanLyId);
    return <TableRow key={item.id} className="cursor-pointer" tabIndex={0} onClick={moChiTiet} onKeyDown={xuLyPhim} aria-label={`Mở nhiệm vụ ${item.tieuDe}`}>
      <TableCell className="whitespace-nowrap font-mono text-xs">{item.ma}</TableCell><TableCell className="max-w-sm whitespace-normal font-medium">{item.tieuDe}</TableCell><TableCell>{item.boPhanQuanLy?.ten ?? "—"}</TableCell><TableCell>{NHAN_UU_TIEN[item.mucUuTien]}</TableCell><TableCell>{dinhDangNgay(item.hanHoanThanh)}</TableCell><TableCell>{item.buocQuyTrinh?.ten ?? (item.coHieuLuc ? "Đang hoạt động" : "Đã ẩn")}</TableCell>
      <TableCell className="whitespace-nowrap text-right"><div className="flex items-center justify-end gap-1.5">{coQuyenSua && <><Button type="button" variant="outline" size="sm" className="shrink-0" onClick={(event) => { event.stopPropagation(); onSua(item); }}>Sửa</Button><Button type="button" variant="outline" size="sm" className="shrink-0" disabled={dangCapNhatId === item.id} onClick={(event) => { event.stopPropagation(); onAnHien(item); }}>{dangCapNhatId === item.id ? "Đang lưu..." : item.coHieuLuc ? "Ẩn" : "Hiện"}</Button></>}{coQuyenXoa && <Button type="button" variant="destructive" size="sm" className="shrink-0" onClick={(event) => { event.stopPropagation(); onXoa(item); }}>Xóa</Button>}</div></TableCell>
    </TableRow>;
  })}</TableBody></Table>;
}

function DsNguoiThucHien({ data, coQuyenGiao, onGo }: {
  data: NhiemVuNguoiThucHienType[];
  coQuyenGiao: boolean;
  onGo: (nguoiDung: NhiemVuNguoiThucHienType["nguoiDung"]) => void;
}) {
  if (!data.length) return <Card className="p-5 text-center text-sm text-muted-foreground">Chưa có người thực hiện.</Card>;
  return <div className="space-y-2">{data.map(({ nguoiDung, boPhan, buocQuyTrinh }) => <Card key={nguoiDung.id} className="flex items-center justify-between gap-3 p-3">
    <div className="min-w-0"><p className="text-sm font-medium">{nguoiDung.ten}</p><p className="text-xs text-muted-foreground">{boPhan.ten}</p><p className="mt-1 flex items-center gap-2 text-xs text-muted-foreground"><span className="size-2.5 rounded-full border" style={{ backgroundColor: buocQuyTrinh?.mau ?? "transparent" }} />{buocQuyTrinh?.ten ?? "Chưa có trạng thái"}</p></div>
    {coQuyenGiao && <Button type="button" variant="destructive" size="sm" className="shrink-0" onClick={() => onGo(nguoiDung)}>Gỡ</Button>}
  </Card>)}</div>;
}

export default function QuanLyNhiemVu() {
  const { coQuyen, coQuyenTaiBoPhan } = usePermission();
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((bp) => !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_XEM, bp.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const [tuKhoa, setTuKhoa] = useState("");
  const [boPhanId, setBoPhanId] = useState("");
  const [mucUuTien, setMucUuTien] = useState("");
  const [trang, setTrang] = useState(1);
  const tuKhoaDebounce = useDebounce(tuKhoa, 400);
  const tuKhoaLoc = tuKhoaDebounce.trim() || undefined;
  const boPhanLoc = boPhanId || undefined;
  const mucUuTienLoc = (mucUuTien || undefined) as MucUuTien | undefined;
  const { data, isLoading, isError, refetch } = useGetDs({ tuKhoa: tuKhoaLoc, boPhanQuanLyId: boPhanLoc, mucUuTien: mucUuTienLoc, page: trang, limit: SO_DONG_MOI_TRANG });
  const { data: tongNhiemVu, isLoading: dangTaiTongNhiemVu } = useGetDs({ tuKhoa: tuKhoaLoc, boPhanQuanLyId: boPhanLoc, page: 1, limit: 1 });
  const { data: nhiemVuUuTienCao, isLoading: dangTaiNhiemVuUuTienCao } = useGetDs({ tuKhoa: tuKhoaLoc, boPhanQuanLyId: boPhanLoc, mucUuTien: MucUuTien.CAO, page: 1, limit: 1 });
  const { data: nhiemVuKhanCap, isLoading: dangTaiNhiemVuKhanCap } = useGetDs({ tuKhoa: tuKhoaLoc, boPhanQuanLyId: boPhanLoc, mucUuTien: MucUuTien.KHAN_CAP, page: 1, limit: 1 });
  const [dangChon, setDangChon] = useState<NhiemVuType | null>(null);
  const [nhiemVuCanXoa, setNhiemVuCanXoa] = useState<NhiemVuType | null>(null);
  const [idDangSua, setIdDangSua] = useState<string | null>(null);
  const [moDialogTao, setMoDialogTao] = useState(false);
  const [moDialogCon, setMoDialogCon] = useState(false);
  const [dangCapNhatId, setDangCapNhatId] = useState<string | null>(null);
  const [moDialogGiao, setMoDialogGiao] = useState(false);
  const [nguoiCanGo, setNguoiCanGo] = useState<NhiemVuNguoiThucHienType["nguoiDung"] | null>(null);
  const chiTietId = dangChon?.id ?? null;
  const { data: chiTiet, isLoading: dangTaiChiTiet, isError: loiChiTiet, refetch: taiLaiChiTiet } = useChiTietNhiemVu(chiTietId);
  const { data: ketQuaChiSo } = useDsChiSo({ boPhanId: chiTiet?.boPhanQuanLyId });
  const dsChiSo = useMemo(() => taoChiSoBieuThuc(ketQuaChiSo?.data ?? []), [ketQuaChiSo?.data]);
  const capNhat = useSuaNhiemVu(dangCapNhatId ?? "");
  const xoa = useXoaNhiemVu(nhiemVuCanXoa?.id ?? "");
  const goNguoi = useGoNguoiThucHien(chiTietId ?? "", nguoiCanGo?.id ?? "");
  const coQuyenGiao = !!chiTiet && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_GIAO, chiTiet.boPhanQuanLyId);

  const datLaiBoLoc = () => { setTuKhoa(""); setBoPhanId(""); setMucUuTien(""); setTrang(1); };
  const doiBoLoc = (capNhatGiaTri: () => void) => { capNhatGiaTri(); setTrang(1); };
  const anHien = (item: NhiemVuType) => {
    setDangCapNhatId(item.id);
    capNhat.mutate({ coHieuLuc: !item.coHieuLuc }, { onSettled: () => setDangCapNhatId(null) });
  };
  const xacNhanXoa = () => {
    if (!nhiemVuCanXoa) return;
    xoa.mutate(undefined, { onSuccess: () => {
      if (dangChon?.id === nhiemVuCanXoa.id) setDangChon(null);
      setNhiemVuCanXoa(null);
    } });
  };
  const xacNhanGo = () => {
    goNguoi.mutate(undefined, { onSuccess: () => setNguoiCanGo(null) });
  };
  const trangHienTai = data?.page ?? trang;
  const tongSoTrang = Math.max(1, data?.totalPages ?? 1);

  return <section className="flex min-h-full flex-col gap-4 p-4">
    <h1 className="text-lg font-semibold">Nhiệm vụ</h1>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Card className="p-4"><p className="text-sm text-muted-foreground">Tổng nhiệm vụ</p>{dangTaiTongNhiemVu ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{tongNhiemVu?.count ?? 0}</p>}</Card>
      <Card className="p-4"><p className="text-sm text-muted-foreground">Nhiệm vụ ưu tiên cao</p>{dangTaiNhiemVuUuTienCao ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{nhiemVuUuTienCao?.count ?? 0}</p>}</Card>
      <Card className="p-4"><p className="text-sm text-muted-foreground">Nhiệm vụ mức ưu tiên khẩn cấp</p>{dangTaiNhiemVuKhanCap ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{nhiemVuKhanCap?.count ?? 0}</p>}</Card>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2"><Button type="button" variant="outline" onClick={datLaiBoLoc}>Đặt lại bộ lọc</Button>{coQuyen(QUYEN.NHIEM_VU_TAO) && <Button type="button" variant="create" onClick={() => setMoDialogTao(true)}><Plus />Thêm nhiệm vụ</Button>}</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><Input aria-label="Tìm nhiệm vụ" placeholder="Tìm theo mã hoặc tiêu đề..." value={tuKhoa} onChange={(event) => doiBoLoc(() => setTuKhoa(event.target.value))} /><Select aria-label="Lọc theo bộ phận" value={boPhanId} onChange={(event) => doiBoLoc(() => setBoPhanId(event.target.value))} disabled={dangTaiBoPhan}><option value="">Tất cả bộ phận</option>{dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}</Select><Select aria-label="Lọc theo ưu tiên" value={mucUuTien} onChange={(event) => doiBoLoc(() => setMucUuTien(event.target.value))}><option value="">Tất cả mức ưu tiên</option>{Object.entries(NHAN_UU_TIEN).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></div>
    {loiBoPhan && <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách bộ phận.</span><Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Thử lại</Button></div>}
    <div className="overflow-x-auto rounded-lg border border-border"><BangNhiemVu data={data?.data ?? []} isLoading={isLoading} isError={isError} onThuLai={() => { void refetch(); }} onMoChiTiet={setDangChon} onSua={(item) => setIdDangSua(item.id)} onXoa={setNhiemVuCanXoa} onAnHien={anHien} dangCapNhatId={dangCapNhatId} coQuyenTaiBoPhan={coQuyenTaiBoPhan} /></div>
    <div className="flex flex-col gap-3 border-t pt-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><p>{data?.count ?? 0} nhiệm vụ</p><div className="flex items-center gap-2"><Button type="button" variant="outline" size="sm" disabled={trangHienTai <= 1 || isLoading || isError} onClick={() => setTrang(trangHienTai - 1)}>Trước</Button><span className="min-w-24 text-center">Trang {trangHienTai} / {tongSoTrang}</span><Button type="button" variant="outline" size="sm" disabled={trangHienTai >= tongSoTrang || isLoading || isError} onClick={() => setTrang(trangHienTai + 1)}>Sau</Button></div></div>
    <DialogNhiemVu open={moDialogTao || !!idDangSua || moDialogCon} onOpenChange={(open) => { if (!open) { setMoDialogTao(false); setIdDangSua(null); setMoDialogCon(false); void refetch(); if (chiTietId) void taiLaiChiTiet(); } }} nhiemVuId={idDangSua} nhiemVuChaId={moDialogCon ? chiTiet?.id : null} boPhanMacDinhId={moDialogCon ? chiTiet?.boPhanQuanLyId : null} />
    <Dialog open={!!nhiemVuCanXoa} onOpenChange={(open) => { if (!open && !xoa.isPending) setNhiemVuCanXoa(null); }}><DialogContent><DialogHeader><DialogTitle>Xóa nhiệm vụ?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa nhiệm vụ “{nhiemVuCanXoa?.tieuDe}” không? Nhiệm vụ đã chốt KPI hoặc còn nhiệm vụ con sẽ không thể xóa.</DialogDescription></DialogHeader><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setNhiemVuCanXoa(null)} disabled={xoa.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanXoa} disabled={xoa.isPending}>{xoa.isPending ? "Đang xóa..." : "Xóa nhiệm vụ"}</Button></div></DialogContent></Dialog>
    {chiTiet && <DialogGiaoNhiemVu open={moDialogGiao} onOpenChange={setMoDialogGiao} nhiemVuId={chiTiet.id} boPhanQuanLyId={chiTiet.boPhanQuanLyId} dsNguoiDaGiaoId={chiTiet.nguoiThucHien.map((item) => item.nguoiDung.id)} />}
    <Dialog open={!!nguoiCanGo} onOpenChange={(open) => { if (!open && !goNguoi.isPending) setNguoiCanGo(null); }}><DialogContent><DialogHeader><DialogTitle>Gỡ người thực hiện?</DialogTitle><DialogDescription>Bạn có chắc muốn gỡ “{nguoiCanGo?.ten}” khỏi nhiệm vụ này không? Người đã chốt KPI sẽ không thể gỡ.</DialogDescription></DialogHeader><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setNguoiCanGo(null)} disabled={goNguoi.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanGo} disabled={goNguoi.isPending}>{goNguoi.isPending ? "Đang gỡ..." : "Gỡ"}</Button></div></DialogContent></Dialog>
    <Sheet open={!!dangChon} onOpenChange={(open) => { if (!open) setDangChon(null); }}><SheetContent className="w-full overflow-y-auto sm:max-w-xl"><SheetHeader className="border-b border-border pb-4 pr-12"><SheetTitle>{chiTiet?.tieuDe ?? dangChon?.tieuDe ?? "Chi tiết nhiệm vụ"}</SheetTitle><SheetDescription>{chiTiet?.ma ?? dangChon?.ma} · {chiTiet?.boPhanQuanLy?.ten ?? dangChon?.boPhanQuanLy?.ten ?? ""}</SheetDescription><p className="text-sm text-muted-foreground">Hạn hoàn thành: {dinhDangNgay(chiTiet?.hanHoanThanh ?? dangChon?.hanHoanThanh)}</p></SheetHeader>
      {dangTaiChiTiet ? <div className="space-y-3 px-4"><Skeleton className="h-16 w-full" /><Skeleton className="h-24 w-full" /><Skeleton className="h-20 w-full" /></div> : loiChiTiet ? <div className="px-4 text-sm text-muted-foreground"><p>Không thể tải chi tiết nhiệm vụ.</p><Button className="mt-3" type="button" variant="outline" size="sm" onClick={() => taiLaiChiTiet()}>Thử lại</Button></div> : chiTiet ? <div className="space-y-6 px-4 pb-6">
        <section className="grid gap-3 text-sm sm:grid-cols-2"><Card className="space-y-1 p-4"><h3 className="font-medium">Trạng thái</h3><p className="text-muted-foreground">{chiTiet.buocQuyTrinh?.ten ?? "Chưa có trạng thái"} · {chiTiet.coHieuLuc ? "Đang hiển thị" : "Đang ẩn"}</p></Card><Card className="space-y-1 p-4"><h3 className="font-medium">Mức ưu tiên</h3><p className="text-muted-foreground">{NHAN_UU_TIEN[chiTiet.mucUuTien]}</p></Card></section>
        <section className="space-y-2"><h3 className="font-medium">Mô tả</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{chiTiet.moTa || "Chưa có mô tả."}</p></section>
        <section className="space-y-2 border-t border-border pt-4"><h3 className="font-medium">KPI</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{chiTiet.moTaKpi || "Chưa có mô tả KPI."}</p>{chiTiet.congThuc && <p className="text-sm text-muted-foreground">Công thức: <code className="rounded bg-muted px-1.5 py-0.5">{hienThiBieuThuc(chiTiet.congThuc.bieuThuc, dsChiSo.filter((chiSo) => chiSo.boPhanId === chiTiet.boPhanQuanLyId))}</code></p>}</section>
        {chiTiet.nhiemVuCha && <section className="space-y-1 border-t border-border pt-4"><h3 className="font-medium">Nhiệm vụ cha</h3><p className="text-sm text-muted-foreground">{chiTiet.nhiemVuCha.ma} · {chiTiet.nhiemVuCha.tieuDe}</p></section>}
        <section className="space-y-3 border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Nhiệm vụ con <span className="text-sm font-normal text-muted-foreground">({chiTiet.nhiemVuCon.length})</span></h3>{chiTiet.nhiemVuCha === null && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_TAO, chiTiet.boPhanQuanLyId) && <Button type="button" variant="create" size="sm" onClick={() => setMoDialogCon(true)}><Plus />Thêm nhiệm vụ con</Button>}</div>{!chiTiet.nhiemVuCon.length ? <Card className="p-5 text-center text-sm text-muted-foreground">Chưa có nhiệm vụ con.</Card> : <div className="space-y-2">{chiTiet.nhiemVuCon.map((item) => <Card key={item.id} className="p-3"><p className="font-mono text-xs text-muted-foreground">{item.ma}</p><p className="text-sm font-medium">{item.tieuDe}</p></Card>)}</div>}</section>
        <section className="space-y-3 border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Người thực hiện <span className="text-sm font-normal text-muted-foreground">({chiTiet.nguoiThucHien.length})</span></h3>{chiTiet.coHieuLuc && coQuyenGiao && <Button type="button" variant="create" size="sm" onClick={() => setMoDialogGiao(true)}><Plus />Giao việc</Button>}</div><DsNguoiThucHien data={chiTiet.nguoiThucHien} coQuyenGiao={coQuyenGiao} onGo={setNguoiCanGo} /></section>
      </div> : null}
    </SheetContent></Sheet>
  </section>;
}
