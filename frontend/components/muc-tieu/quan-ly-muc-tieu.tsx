"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import DialogCapNhatTienDo from "@/components/muc-tieu/dialog/dialog-cap-nhat-tien-do";
import DialogKetQuaChinh from "@/components/muc-tieu/dialog/dialog-ket-qua-chinh";
import DialogMucTieu from "@/components/muc-tieu/dialog/dialog-muc-tieu";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import type { KetQuaChinhType, MucTieuType, QueryMucTieuType } from "@/features/muc-tieu/type/muc-tieu.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { useXoaKetQuaChinh } from "@/hooks/use-ket-qua-chinh";
import { useChiTietMucTieu, useDsMucTieu, useXoaMucTieu } from "@/hooks/use-muc-tieu";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { dinhDangGiaTriTienDo, layMauTienDo } from "@/utils/muc-tieu/mau-tien-do";
import { Plus } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";

const SO_DONG_MOI_TRANG = 10;

function dinhDangNgay(ngay?: string | number | null) {
  if (!ngay) return "—";
  const date = new Date(ngay);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("vi-VN");
}

function ThanhTienDo({ tienDo }: { tienDo: number }) {
  const giaTriHienThi = Number.isFinite(tienDo) ? tienDo : 0;
  const doRong = Math.min(100, giaTriHienThi);
  const mauTienDo = layMauTienDo(giaTriHienThi);

  return (
    <div className="min-w-28 space-y-1.5">
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Tiến độ mục tiêu" aria-valuemin={0} aria-valuemax={100} aria-valuenow={doRong} aria-valuetext={`${dinhDangGiaTriTienDo(giaTriHienThi)}%`}>
        <div className={`h-full rounded-full ${mauTienDo.thanh}`} style={{ width: `${doRong}%` }} />
      </div>
      <p className={`text-xs tabular-nums ${mauTienDo.nhan}`}>{dinhDangGiaTriTienDo(giaTriHienThi)}%</p>
    </div>
  );
}

function DongMucTieu({
  mucTieu,
  onMoChiTiet,
  onSua,
  onXoa,
  coQuyenSua,
  coQuyenXoa,
}: {
  mucTieu: MucTieuType;
  onMoChiTiet: (mucTieu: MucTieuType) => void;
  onSua: (mucTieu: MucTieuType) => void;
  onXoa: (mucTieu: MucTieuType) => void;
  coQuyenSua: boolean;
  coQuyenXoa: boolean;
}) {
  const moChiTiet = () => onMoChiTiet(mucTieu);
  const xuLyPhim = (event: KeyboardEvent<HTMLTableRowElement>) => {
    if (event.target instanceof HTMLElement && event.target.closest("button")) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      moChiTiet();
    }
  };

  return (
    <TableRow className="cursor-pointer" tabIndex={0} onClick={moChiTiet} onKeyDown={xuLyPhim} aria-label={`Mở mục tiêu ${mucTieu.tieuDe}`}>
      <TableCell className="max-w-sm whitespace-normal font-medium">{mucTieu.tieuDe}</TableCell>
      <TableCell>{mucTieu.boPhan.ten}</TableCell>
      <TableCell>{dinhDangNgay(mucTieu.ngayBatDau)}</TableCell>
      <TableCell>{dinhDangNgay(mucTieu.ngayKetThuc)}</TableCell>
      <TableCell className="text-center tabular-nums">{mucTieu._count?.ketQuaChinh ?? 0}</TableCell>
      <TableCell><ThanhTienDo tienDo={mucTieu.tienDo} /></TableCell>
      <TableCell className="text-right">
        <div className="flex justify-end gap-2">
          {coQuyenSua && <Button type="button" variant="outline" size="sm" onClick={(event) => { event.stopPropagation(); onSua(mucTieu); }}>Sửa</Button>}
          {coQuyenXoa && <Button type="button" variant="destructive" size="sm" onClick={(event) => { event.stopPropagation(); onXoa(mucTieu); }}>Xóa</Button>}
        </div>
      </TableCell>
    </TableRow>
  );
}

function BangMucTieu({
  isLoading,
  isError,
  dsMucTieu,
  onThuLai,
  onMoChiTiet,
  onSua,
  onXoa,
  coQuyenTaiBoPhan,
}: {
  isLoading: boolean;
  isError: boolean;
  dsMucTieu: MucTieuType[];
  onThuLai: () => void;
  onMoChiTiet: (mucTieu: MucTieuType) => void;
  onSua: (mucTieu: MucTieuType) => void;
  onXoa: (mucTieu: MucTieuType) => void;
  coQuyenTaiBoPhan: (maQuyen: MaQuyen, boPhanId?: string) => boolean;
}) {
  if (isLoading) {
    return (
      <Table><TableHeader><TableRow><TableHead>Mục tiêu</TableHead><TableHead>Bộ phận</TableHead><TableHead>Ngày bắt đầu</TableHead><TableHead>Ngày kết thúc</TableHead><TableHead className="text-center">Kết quả chính</TableHead><TableHead>Tiến độ</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>
        {Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => <TableRow key={index} aria-label="Đang tải danh sách mục tiêu">{Array.from({ length: 7 }, (_, cot) => <TableCell key={cot}><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}
      </TableBody></Table>
    );
  }

  if (isError) {
    return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center"><div className="space-y-3 text-sm text-muted-foreground"><p>Không thể tải danh sách mục tiêu.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></TableCell></TableRow></TableBody></Table>;
  }

  if (dsMucTieu.length === 0) {
    return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center text-sm text-muted-foreground">Chưa có mục tiêu phù hợp.</TableCell></TableRow></TableBody></Table>;
  }

  return (
    <Table><TableHeader><TableRow><TableHead>Mục tiêu</TableHead><TableHead>Bộ phận</TableHead><TableHead>Ngày bắt đầu</TableHead><TableHead>Ngày kết thúc</TableHead><TableHead className="text-center">Kết quả chính</TableHead><TableHead>Tiến độ</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>
      {dsMucTieu.map((item) => <DongMucTieu key={item.id} mucTieu={item} onMoChiTiet={onMoChiTiet} onSua={onSua} onXoa={onXoa} coQuyenSua={coQuyenTaiBoPhan(QUYEN.MUC_TIEU_SUA, item.boPhanId)} coQuyenXoa={coQuyenTaiBoPhan(QUYEN.MUC_TIEU_XOA, item.boPhanId)} />)}
    </TableBody></Table>
  );
}

export default function QuanLyMucTieu() {
  const { coQuyen, coQuyenTaiBoPhan } = usePermission();
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiTaiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((bp) => !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.MUC_TIEU_XEM, bp.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const [tuKhoa, setTuKhoa] = useState("");
  const [boPhanId, setBoPhanId] = useState("");
  const [trang, setTrang] = useState(1);
  const tuKhoaDebounce = useDebounce(tuKhoa, 400);
  const params: QueryMucTieuType = { tuKhoa: tuKhoaDebounce.trim() || undefined, boPhanId: boPhanId || undefined };
  const { data, isLoading, isError, refetch } = useDsMucTieu(params);
  const dsMucTieu = data?.data ?? [];
  const tongSoTrang = Math.max(1, Math.ceil(dsMucTieu.length / SO_DONG_MOI_TRANG));
  const trangHienTai = Math.min(trang, tongSoTrang);
  const dsMucTieuHienThi = dsMucTieu.slice((trangHienTai - 1) * SO_DONG_MOI_TRANG, trangHienTai * SO_DONG_MOI_TRANG);
  const tongKetQuaChinh = dsMucTieu.reduce((tong, item) => tong + (item._count?.ketQuaChinh ?? 0), 0);
  const soMucTieuCoKetQua = dsMucTieu.filter((item) => (item._count?.ketQuaChinh ?? 0) > 0).length;
  const soBoPhanCoMucTieu = new Set(dsMucTieu.map((item) => item.boPhanId)).size;
  const [mucTieuDangChon, setMucTieuDangChon] = useState<MucTieuType | null>(null);
  const [mucTieuDangSua, setMucTieuDangSua] = useState<MucTieuType | null>(null);
  const [moDialogTao, setMoDialogTao] = useState(false);
  const [mucTieuCanXoa, setMucTieuCanXoa] = useState<MucTieuType | null>(null);
  const [ketQuaDangSua, setKetQuaDangSua] = useState<KetQuaChinhType | null>(null);
  const [moDialogKetQua, setMoDialogKetQua] = useState(false);
  const [ketQuaCanXoa, setKetQuaCanXoa] = useState<KetQuaChinhType | null>(null);
  const [ketQuaDangCapNhat, setKetQuaDangCapNhat] = useState<KetQuaChinhType | null>(null);
  const chiTietId = mucTieuDangChon?.id ?? null;
  const { data: chiTiet, isLoading: dangTaiChiTiet, isError: loiChiTiet, refetch: taiLaiChiTiet } = useChiTietMucTieu(chiTietId);
  const xoaMucTieu = useXoaMucTieu();
  const xoaKetQua = useXoaKetQuaChinh(ketQuaCanXoa?.id ?? "");

  const datLaiBoLoc = () => {
    setTuKhoa("");
    setBoPhanId("");
    setTrang(1);
  };
  const capNhatTuKhoa = (giaTri: string) => {
    setTuKhoa(giaTri);
    setTrang(1);
  };
  const capNhatBoPhan = (giaTri: string) => {
    setBoPhanId(giaTri);
    setTrang(1);
  };
  const dongDialogMucTieu = (open: boolean) => {
    if (!open) {
      setMoDialogTao(false);
      setMucTieuDangSua(null);
      void refetch();
    }
  };
  const dongDialogKetQua = (open: boolean) => {
    if (!open) {
      setMoDialogKetQua(false);
      setKetQuaDangSua(null);
      if (chiTietId) void taiLaiChiTiet();
    }
  };
  const dongDialogCapNhatTienDo = (open: boolean) => {
    if (!open) {
      setKetQuaDangCapNhat(null);
      if (chiTietId) void taiLaiChiTiet();
    }
  };

  return (
    <section className="flex min-h-full flex-col gap-4 p-4">
      <h1 className="text-lg font-semibold">OKR / Mục tiêu</h1>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { nhan: "Tổng mục tiêu", giaTri: data?.count ?? 0 },
          { nhan: "Mục tiêu có kết quả chính", giaTri: soMucTieuCoKetQua },
          { nhan: "Tổng kết quả chính", giaTri: tongKetQuaChinh },
          { nhan: "Bộ phận có mục tiêu", giaTri: soBoPhanCoMucTieu },
        ].map((muc) => (
          <Card key={muc.nhan} className="p-4">
            <p className="text-sm text-muted-foreground">{muc.nhan}</p>
            {isLoading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{muc.giaTri}</p>}
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" variant="outline" onClick={datLaiBoLoc}>Đặt lại bộ lọc</Button>
        {coQuyen(QUYEN.MUC_TIEU_TAO) && <Button type="button" variant="create" onClick={() => setMoDialogTao(true)}><Plus />Thêm mục tiêu</Button>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Input
          aria-label="Tìm mục tiêu theo từ khóa"
          placeholder="Tìm theo tiêu đề hoặc mô tả..."
          value={tuKhoa}
          onChange={(event) => capNhatTuKhoa(event.target.value)}
          className="border-input bg-background text-foreground placeholder:text-muted-foreground"
        />
        <Select
          aria-label="Lọc theo bộ phận"
          value={boPhanId}
          onChange={(event) => capNhatBoPhan(event.target.value)}
          className="border-input bg-background text-foreground"
        >
          <option value="">Tất cả bộ phận</option>
          {dangTaiBoPhan && <option value="" disabled>Đang tải bộ phận...</option>}
          {dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}
        </Select>
      </div>

      {loiTaiBoPhan && <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách bộ phận.</span><Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại</Button></div>}

      <div className="overflow-x-auto rounded-lg border border-border">
        <BangMucTieu
          isLoading={isLoading}
          isError={isError}
          dsMucTieu={dsMucTieuHienThi}
          onThuLai={() => { void refetch(); }}
          onMoChiTiet={setMucTieuDangChon}
          onSua={setMucTieuDangSua}
          onXoa={setMucTieuCanXoa}
          coQuyenTaiBoPhan={coQuyenTaiBoPhan}
        />
      </div>

      <div className="flex flex-col gap-3 border-t pt-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>{data?.count ?? 0} mục tiêu</p>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="sm" disabled={trangHienTai <= 1 || isLoading || isError} onClick={() => setTrang(trangHienTai - 1)}>Trước</Button>
          <span className="min-w-24 text-center">Trang {trangHienTai} / {tongSoTrang}</span>
          <Button type="button" variant="outline" size="sm" disabled={trangHienTai >= tongSoTrang || isLoading || isError} onClick={() => setTrang(trangHienTai + 1)}>Sau</Button>
        </div>
      </div>

      <DialogMucTieu open={moDialogTao || !!mucTieuDangSua} onOpenChange={dongDialogMucTieu} mucTieuDangSua={mucTieuDangSua} />
      <Sheet open={!!mucTieuDangChon} onOpenChange={(open) => { if (!open) setMucTieuDangChon(null); }}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader className="border-b border-border pb-4 pr-12">
            <SheetTitle>{chiTiet?.tieuDe ?? mucTieuDangChon?.tieuDe ?? "Chi tiết mục tiêu"}</SheetTitle>
            <SheetDescription>{chiTiet?.boPhan.ten ?? mucTieuDangChon?.boPhan.ten}</SheetDescription>
            <p className="text-sm text-muted-foreground">{dinhDangNgay(chiTiet?.ngayBatDau ?? mucTieuDangChon?.ngayBatDau)} – {dinhDangNgay(chiTiet?.ngayKetThuc ?? mucTieuDangChon?.ngayKetThuc)}</p>
          </SheetHeader>
          {dangTaiChiTiet ? (
            <div className="space-y-3 px-4"><Skeleton className="h-16 w-full" /><Skeleton className="h-28 w-full" /></div>
          ) : loiChiTiet ? (
            <div className="px-4 text-sm text-muted-foreground"><p>Không thể tải chi tiết mục tiêu.</p><Button className="mt-3" type="button" variant="outline" size="sm" onClick={() => taiLaiChiTiet()}>Thử lại</Button></div>
          ) : chiTiet ? (
            <div className="space-y-6 px-4 pb-6">
              <section className="space-y-2 rounded-lg border border-border bg-muted/30 p-4">
                <div className="flex items-center justify-between gap-3 text-sm">
                  <h3 className="font-medium">Tiến độ tổng</h3>
                  <span className={`tabular-nums ${layMauTienDo(chiTiet.tienDo).nhan}`}>{dinhDangGiaTriTienDo(chiTiet.tienDo)}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Tiến độ tổng mục tiêu" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, chiTiet.tienDo)} aria-valuetext={`${dinhDangGiaTriTienDo(chiTiet.tienDo)}%`}>
                  <div className={`h-full rounded-full ${layMauTienDo(chiTiet.tienDo).thanh}`} style={{ width: `${Math.min(100, chiTiet.tienDo)}%` }} />
                </div>
              </section>
              <section className="space-y-2">
                <h3 className="font-medium">Mô tả</h3>
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{chiTiet.moTa || "Chưa có mô tả."}</p>
              </section>
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <h3 className="font-medium">Kết quả chính <span className="text-sm font-normal text-muted-foreground">({chiTiet.ketQuaChinh.length})</span></h3>
                  {coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_TAO, chiTiet.boPhanId) && <Button type="button" variant="create" size="sm" onClick={() => setMoDialogKetQua(true)}><Plus />Thêm kết quả chính</Button>}
                </div>
                {!chiTiet.ketQuaChinh.length ? (
                  <Card className="p-5 text-center text-sm text-muted-foreground">Chưa có kết quả chính.</Card>
                ) : (
                  <div className="space-y-3">
                    {chiTiet.ketQuaChinh.map((ketQua) => (
                      <Card key={ketQua.id} className="space-y-3 p-4">
                        <div className="space-y-2">
                          <p className="font-medium">{ketQua.tieuDe}</p>
                          {ketQua.moTa && <p className="text-sm leading-6 text-muted-foreground">{ketQua.moTa}</p>}
                          <p className="text-sm tabular-nums">{dinhDangGiaTriTienDo(ketQua.giaTriBatDau)} <span className="px-1 text-muted-foreground">→</span> {dinhDangGiaTriTienDo(ketQua.giaTriHienTai)} / {dinhDangGiaTriTienDo(ketQua.giaTriMucTieu)}{ketQua.donViDo ? ` ${ketQua.donViDo}` : ""}</p>
                          <ThanhTienDo tienDo={ketQua.tienDo} />
                        </div>
                        {(coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_SUA, chiTiet.boPhanId) || coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_XOA, chiTiet.boPhanId)) && (
                          <div className="flex gap-2 border-t border-border pt-3">
                            {coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_SUA, chiTiet.boPhanId) && <Button type="button" variant="outline" size="sm" onClick={() => setKetQuaDangCapNhat(ketQua)}>Cập nhật tiến độ</Button>}
                            {coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_SUA, chiTiet.boPhanId) && <Button type="button" variant="outline" size="sm" onClick={() => { setKetQuaDangSua(ketQua); setMoDialogKetQua(true); }}>Sửa</Button>}
                            {coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_XOA, chiTiet.boPhanId) && <Button type="button" variant="destructive" size="sm" onClick={() => setKetQuaCanXoa(ketQua)}>Xóa</Button>}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
      {chiTietId && <DialogKetQuaChinh open={moDialogKetQua || !!ketQuaDangSua} onOpenChange={dongDialogKetQua} mucTieuId={chiTietId} ketQuaDangSua={ketQuaDangSua} />}
      <DialogCapNhatTienDo open={!!ketQuaDangCapNhat} onOpenChange={dongDialogCapNhatTienDo} ketQua={ketQuaDangCapNhat} />
      <Dialog open={!!mucTieuCanXoa} onOpenChange={(open) => { if (!open) setMucTieuCanXoa(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xóa mục tiêu</DialogTitle><DialogDescription>Bạn có chắc muốn xóa mục tiêu “{mucTieuCanXoa?.tieuDe}”? Hành động này sẽ xóa mềm mục tiêu.</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setMucTieuCanXoa(null)}>Hủy</Button><Button type="button" variant="destructive" disabled={xoaMucTieu.isPending} onClick={() => { if (mucTieuCanXoa) xoaMucTieu.mutate(mucTieuCanXoa.id, { onSuccess: () => { setMucTieuCanXoa(null); if (chiTietId === mucTieuCanXoa.id) setMucTieuDangChon(null); void refetch(); } }); }}>{xoaMucTieu.isPending ? "Đang xóa..." : "Xóa mục tiêu"}</Button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!ketQuaCanXoa} onOpenChange={(open) => { if (!open) setKetQuaCanXoa(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xóa kết quả chính</DialogTitle><DialogDescription>Bạn có chắc muốn xóa kết quả chính “{ketQuaCanXoa?.tieuDe}”?</DialogDescription></DialogHeader>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => setKetQuaCanXoa(null)}>Hủy</Button><Button type="button" variant="destructive" disabled={xoaKetQua.isPending} onClick={() => xoaKetQua.mutate(undefined, { onSuccess: () => { setKetQuaCanXoa(null); void taiLaiChiTiet(); } })}>{xoaKetQua.isPending ? "Đang xóa..." : "Xóa kết quả chính"}</Button></div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
