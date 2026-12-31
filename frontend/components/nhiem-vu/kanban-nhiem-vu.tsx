"use client";

import { DndContext, DragOverlay, MouseSensor, TouchSensor, pointerWithin, useDndMonitor, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { GripVertical } from "lucide-react";
import { useState } from "react";
import { MAU_UU_TIEN, NHAN_UU_TIEN } from "@/components/nhiem-vu/uu-tien";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { MucUuTien, type NhiemVuType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import type { BuocQuyTrinhType, QuyTrinhType } from "@/features/quy-trinh/type/quy-trinh.types";
import { useAuth } from "@/hooks/use-auth";
import { useDoiTrangThaiCaNhan, useGetDs } from "@/hooks/use-nhiem-vu";
import { useQuyTrinhBoPhan } from "@/hooks/use-quy-trinh";

const SO_THE_MOI_COT = 5;
const SO_NHIEM_VU_TOI_DA = 100;
const MOT_NGAY = 24 * 60 * 60 * 1000;
const LUOI_COT = "grid items-start gap-3 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]";

type TrangThaiKeo = "duoc" | "khong" | null;

function buocCuaNguoi(item: NhiemVuType, nguoiDungId?: string) {
  return item.nguoiThucHien.find((n) => n.nguoiDungId === nguoiDungId)?.buocQuyTrinh?.id ?? null;
}

// Người chưa có bước nào thì backend cho chọn bước bất kỳ
function dsBuocDich(quyTrinh: QuyTrinhType, tuBuocId: string | null) {
  if (!tuBuocId) return quyTrinh.buoc;
  const idDich = new Set(quyTrinh.chuyenBuoc.filter((cb) => cb.tuBuocId === tuBuocId).map((cb) => cb.denBuocId));
  return quyTrinh.buoc.filter((buoc) => idDich.has(buoc.id));
}

function moTaHan(han: string, daXong: boolean) {
  const [nam, thang, ngay] = han.slice(0, 10).split("-").map(Number);
  const homNay = new Date();
  const conLai = Math.round((Date.UTC(nam, thang - 1, ngay) - Date.UTC(homNay.getFullYear(), homNay.getMonth(), homNay.getDate())) / MOT_NGAY);
  const ngayVn = new Date(nam, thang - 1, ngay).toLocaleDateString("vi-VN");

  if (daXong) return { nhan: `Hạn ${ngayVn}`, ngayVn, lop: "text-muted-foreground" };
  if (conLai < 0) return { nhan: `Trễ ${-conLai} ngày`, ngayVn, lop: "font-semibold text-red-700" };
  if (conLai === 0) return { nhan: "Hạn hôm nay", ngayVn, lop: "font-semibold text-amber-700" };
  return { nhan: `Còn ${conLai} ngày`, ngayVn, lop: "text-muted-foreground" };
}

function TheNhiemVu({ item, quyTrinh, buocId, vuaChuyen, onMoChiTiet, onDaChuyen }: {
  item: NhiemVuType;
  quyTrinh: QuyTrinhType;
  buocId: string | null;
  vuaChuyen: boolean;
  onMoChiTiet: (item: NhiemVuType) => void;
  onDaChuyen: (nhiemVuId: string) => void;
}) {
  const doiTrangThai = useDoiTrangThaiCaNhan(item.id);
  const [buocChoXacNhan, setBuocChoXacNhan] = useState<BuocQuyTrinhType | null>(null);

  const daXacNhan = !!item.buocQuyTrinh?.laBuocCuoi;
  const lyDoKhoa = daXacNhan ? "Đã xác nhận" : !item.coHieuLuc ? "Đang ẩn" : null;
  const dsDich = lyDoKhoa ? [] : dsBuocDich(quyTrinh, buocId);
  const { setNodeRef, listeners, isDragging } = useDraggable({ id: item.id, disabled: !dsDich.length || doiTrangThai.isPending });

  const chuyen = (buoc: BuocQuyTrinhType) => doiTrangThai.mutate({ buocQuyTrinhId: buoc.id }, { onSuccess: () => { setBuocChoXacNhan(null); onDaChuyen(item.id); } });
  const yeuCauChuyen = (buoc: BuocQuyTrinhType) => { if (buoc.laBuocCuoi) setBuocChoXacNhan(buoc); else chuyen(buoc); };

  useDndMonitor({
    onDragEnd: ({ active, over }) => {
      if (active.id !== item.id) return;
      const dich = dsDich.find((buoc) => buoc.id === over?.id);
      if (dich) yeuCauChuyen(dich);
    },
  });

  const soDaXong = item.nguoiThucHien.filter((n) => n.buocQuyTrinh?.laBuocCuoi).length;
  const toiDaXong = !!quyTrinh.buoc.find((buoc) => buoc.id === buocId)?.laBuocCuoi;
  const moiNguoiXong = soDaXong === item.nguoiThucHien.length;
  const han = item.hanHoanThanh ? moTaHan(item.hanHoanThanh, toiDaXong) : null;
  const uuTienNoiBat = item.mucUuTien === MucUuTien.CAO || item.mucUuTien === MucUuTien.KHAN_CAP;
  const coDuongLui = !!buocChoXacNhan && quyTrinh.chuyenBuoc.some((cb) => cb.tuBuocId === buocChoXacNhan.id);

  return <>
    <Card ref={setNodeRef} className={`space-y-3 p-3 ${isDragging || doiTrangThai.isPending ? "opacity-50" : ""} ${vuaChuyen ? "ring-2 ring-primary/40" : ""}`}>
      <div {...listeners} onClick={() => onMoChiTiet(item)} className={`space-y-2 touch-manipulation select-none ${dsDich.length ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}>
        <div className="flex items-start gap-1.5">
          {!!dsDich.length && <GripVertical aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
          <div className="min-w-0">
            <button type="button" className="line-clamp-2 cursor-pointer rounded-sm py-0.5 text-left text-base leading-snug font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" title={item.tieuDe}>{item.tieuDe}</button>
            <p className="font-mono text-xs text-muted-foreground">{item.ma}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          {han && <span className={`tabular-nums ${han.lop}`} title={`Hạn hoàn thành: ${han.ngayVn}`}>{han.nhan}</span>}
          {uuTienNoiBat && <Badge variant={MAU_UU_TIEN[item.mucUuTien]}>{NHAN_UU_TIEN[item.mucUuTien]}</Badge>}
          {item.nguoiThucHien.length > 1 && <span className="tabular-nums text-muted-foreground">{soDaXong}/{item.nguoiThucHien.length} người đã xong</span>}
          {toiDaXong && !lyDoKhoa && moiNguoiXong && <Badge variant="warning">Chờ xác nhận</Badge>}
          {lyDoKhoa && <Badge variant={daXacNhan ? "success" : "secondary"}>{lyDoKhoa}</Badge>}
        </div>
      </div>
      {!!dsDich.length && <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="outline" size="lg" className="w-full" disabled={doiTrangThai.isPending} aria-label={`${doiTrangThai.isPending ? "Đang chuyển" : "Đổi trạng thái"}: ${item.tieuDe}`} />}>{doiTrangThai.isPending ? "Đang chuyển..." : "Đổi trạng thái"}</DropdownMenuTrigger>
        <DropdownMenuContent>
          {dsDich.map((buoc) => <DropdownMenuItem key={buoc.id} className="min-h-11 cursor-pointer px-3" onClick={() => yeuCauChuyen(buoc)}>
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: buoc.mau ?? "transparent" }} />{buoc.nhan}
          </DropdownMenuItem>)}
        </DropdownMenuContent>
      </DropdownMenu>}
    </Card>
    <Dialog open={!!buocChoXacNhan} onOpenChange={(open) => { if (!open && !doiTrangThai.isPending) setBuocChoXacNhan(null); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Chuyển sang {buocChoXacNhan?.nhan}?</DialogTitle>
          <DialogDescription>Phần việc của bạn trong “{item.tieuDe}” sẽ được ghi là đã xong. {coDuongLui ? "Bạn vẫn mở lại được khi nhiệm vụ chưa được xác nhận." : "Quy trình này không có bước quay lại."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" size="lg" disabled={doiTrangThai.isPending} onClick={() => setBuocChoXacNhan(null)}>Hủy</Button>
          <Button type="button" size="lg" disabled={doiTrangThai.isPending} onClick={() => { if (buocChoXacNhan) chuyen(buocChoXacNhan); }}>{doiTrangThai.isPending ? "Đang chuyển..." : buocChoXacNhan?.nhan}</Button>
        </div>
      </DialogContent>
    </Dialog>
  </>;
}

function Cot({ buoc, soThe, trangThaiKeo, children }: {
  buoc: BuocQuyTrinhType | null;
  soThe: number;
  trangThaiKeo: TrangThaiKeo;
  children: (soHien: number) => React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: buoc?.id ?? "chua-co-trang-thai", disabled: trangThaiKeo !== "duoc" });
  const [soHien, setSoHien] = useState(SO_THE_MOI_COT);
  const lopKeo = trangThaiKeo === "duoc" ? `outline-2 outline-dashed outline-primary/60 ${isOver ? "bg-primary/10" : "bg-muted/40"}` : trangThaiKeo === "khong" ? "bg-muted/40 opacity-60" : "bg-muted/40";

  return <section ref={setNodeRef} aria-label={buoc?.nhan ?? "Chưa có trạng thái"} className={`min-h-64 space-y-2 rounded-xl p-2 transition-[opacity,background-color] motion-reduce:transition-none ${lopKeo}`}>
    <h2 className="flex items-center gap-2 px-1 text-base font-semibold">
      <span aria-hidden="true" className="size-3 shrink-0 rounded-full border" style={{ backgroundColor: buoc?.mau ?? "transparent" }} />
      {buoc?.nhan ?? "Chưa có trạng thái"}
      <span className="font-normal tabular-nums text-muted-foreground">{soThe}</span>
      {trangThaiKeo === "duoc" && <span className="ml-auto text-sm font-normal text-primary">Thả vào đây</span>}
    </h2>
    {children(soHien)}
    {!soThe && <p className="py-8 text-center text-sm text-muted-foreground">Chưa có việc</p>}
    {soThe > soHien && <Button type="button" variant="ghost" size="lg" className="w-full" onClick={() => setSoHien(soHien + SO_THE_MOI_COT)}>Xem thêm {soThe - soHien}</Button>}
  </section>;
}

function KhungCho() {
  return <div className={LUOI_COT}>{Array.from({ length: 3 }, (_, cot) => <div key={cot} className="min-h-64 space-y-2 rounded-xl bg-muted/40 p-2">
    <Skeleton className="h-6 w-28" />
    {Array.from({ length: 2 }, (_, the) => <Skeleton key={the} className="h-32 w-full" />)}
  </div>)}</div>;
}

function ThongBao({ children }: { children: React.ReactNode }) {
  return <Card className="flex min-h-64 flex-col items-center justify-center gap-3 p-6 text-center text-sm text-muted-foreground">{children}</Card>;
}

export default function KanbanNhiemVu({ tuKhoa, mucUuTien, onMoChiTiet }: {
  tuKhoa?: string;
  mucUuTien?: MucUuTien;
  onMoChiTiet: (item: NhiemVuType) => void;
}) {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useGetDs({ tuKhoa, cuaToi: true, mucUuTien, page: 1, limit: SO_NHIEM_VU_TOI_DA });
  const [boPhanChon, setBoPhanChon] = useState("");
  const [idDangKeo, setIdDangKeo] = useState<string | null>(null);
  const [idVuaChuyen, setIdVuaChuyen] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );

  const dsNhiemVu = data?.data ?? [];
  // Mỗi bộ phận có quy trình riêng nên mỗi lần chỉ xếp cột cho một bộ phận
  const dsBoPhan = [...new Map(dsNhiemVu.map((item) => [item.boPhanQuanLyId, item.boPhanQuanLy?.ten ?? "Không rõ bộ phận"])).entries()];
  const boPhanId = dsBoPhan.some(([id]) => id === boPhanChon) ? boPhanChon : (dsBoPhan[0]?.[0] ?? null);
  const quyTrinh = useQuyTrinhBoPhan(boPhanId);

  if (isLoading) return <KhungCho />;
  if (isError) return <ThongBao><p>Không thể tải nhiệm vụ của bạn.</p><Button type="button" variant="outline" onClick={() => { void refetch(); }}>Thử lại</Button></ThongBao>;
  if (!dsNhiemVu.length) return <ThongBao>Không có nhiệm vụ nào khớp. Thử đặt lại bộ lọc.</ThongBao>;
  if (quyTrinh.isLoading) return <KhungCho />;
  if (quyTrinh.isError || !quyTrinh.data) return <ThongBao><p>Không thể tải quy trình của bộ phận.</p><Button type="button" variant="outline" onClick={() => { void quyTrinh.refetch(); }}>Thử lại</Button></ThongBao>;
  if (!quyTrinh.data.buoc.length) return <ThongBao>Quy trình của bộ phận chưa có bước nào.</ThongBao>;

  const dsBuoc = [...quyTrinh.data.buoc].sort((a, b) => a.thuTu - b.thuTu);
  const idBuoc = new Set(dsBuoc.map((buoc) => buoc.id));
  // Việc gấp lên trước; thẻ vừa chuyển đứng đầu cột để không bị khuất sau "Xem thêm"
  const theCuaBoPhan = dsNhiemVu
    .filter((item) => item.boPhanQuanLyId === boPhanId)
    .sort((a, b) => Number(b.id === idVuaChuyen) - Number(a.id === idVuaChuyen) || (a.hanHoanThanh ?? "9999").localeCompare(b.hanHoanThanh ?? "9999"));
  const theKhongCoBuoc = theCuaBoPhan.filter((item) => !idBuoc.has(buocCuaNguoi(item, user?.id) ?? ""));
  const dsCot: (BuocQuyTrinhType | null)[] = theKhongCoBuoc.length ? [null, ...dsBuoc] : dsBuoc;

  const theDangKeo = theCuaBoPhan.find((item) => item.id === idDangKeo);
  const idDich = new Set(theDangKeo ? dsBuocDich(quyTrinh.data, buocCuaNguoi(theDangKeo, user?.id)).map((buoc) => buoc.id) : []);

  return <div className="space-y-3">
    {(dsBoPhan.length > 1 || (data?.count ?? 0) > SO_NHIEM_VU_TOI_DA) && <div className="flex flex-wrap items-center gap-3">
      {dsBoPhan.length > 1 && <Select aria-label="Bộ phận" className="w-full sm:w-72" value={boPhanId ?? ""} onValueChange={setBoPhanChon}>
        {dsBoPhan.map(([id, ten]) => <option key={id} value={id}>{ten}</option>)}
      </Select>}
      {(data?.count ?? 0) > SO_NHIEM_VU_TOI_DA && <p className="text-sm text-muted-foreground">Chỉ hiện {SO_NHIEM_VU_TOI_DA} nhiệm vụ đầu.</p>}
    </div>}
    <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragStart={({ active }) => setIdDangKeo(String(active.id))} onDragEnd={() => setIdDangKeo(null)} onDragCancel={() => setIdDangKeo(null)}>
      <div className={LUOI_COT}>{dsCot.map((buoc) => {
        const the = buoc ? theCuaBoPhan.filter((item) => buocCuaNguoi(item, user?.id) === buoc.id) : theKhongCoBuoc;
        const laCotNguon = !!theDangKeo && buocCuaNguoi(theDangKeo, user?.id) === (buoc?.id ?? null);
        const trangThaiKeo: TrangThaiKeo = !theDangKeo || laCotNguon ? null : buoc && idDich.has(buoc.id) ? "duoc" : "khong";
        return <Cot key={buoc?.id ?? "chua-co-trang-thai"} buoc={buoc} soThe={the.length} trangThaiKeo={trangThaiKeo}>
          {(soHien) => the.slice(0, soHien).map((item) => <TheNhiemVu key={item.id} item={item} quyTrinh={quyTrinh.data} buocId={buoc?.id ?? null} vuaChuyen={item.id === idVuaChuyen} onMoChiTiet={onMoChiTiet} onDaChuyen={setIdVuaChuyen} />)}
        </Cot>;
      })}</div>
      <DragOverlay dropAnimation={null}>
        {theDangKeo && <Card className="cursor-grabbing p-3 shadow-lg"><p className="line-clamp-2 text-base leading-snug font-medium">{theDangKeo.tieuDe}</p><p className="font-mono text-xs text-muted-foreground">{theDangKeo.ma}</p></Card>}
      </DragOverlay>
    </DndContext>
  </div>;
}
