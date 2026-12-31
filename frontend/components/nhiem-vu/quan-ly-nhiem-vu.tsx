"use client";

import { DongThongBao, DongTrong } from "@/components/ui/bang-co-dinh";
import { Badge } from "@/components/ui/badge";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import { TheSoLieu } from "@/components/ui/the-so-lieu";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import MucChiSo from "@/components/nhiem-vu/chi-so/muc-chi-so";
import DialogGiaoNhiemVu from "@/components/nhiem-vu/dialog/dialog-giao-nhiem-vu";
import DialogNhiemVu from "@/components/nhiem-vu/dialog/dialog-nhiem-vu";
import MucKetQuaChinh from "@/components/nhiem-vu/lien-ket/muc-ket-qua-chinh";
import MucVanBanCanCu from "@/components/nhiem-vu/lien-ket/muc-van-ban-can-cu";
import KanbanNhiemVu from "@/components/nhiem-vu/kanban-nhiem-vu";
import { MAU_UU_TIEN, NHAN_UU_TIEN } from "@/components/nhiem-vu/uu-tien";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import { MucUuTien, type NhiemVuNguoiThucHienType, type NhiemVuType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import type { BuocQuyTrinhType } from "@/features/quy-trinh/type/quy-trinh.types";
import { useAuth } from "@/hooks/use-auth";
import { useBoPhanDangChon } from "@/hooks/use-bo-phan-dang-chon";
import { useDebounce } from "@/hooks/use-debounce";
import { useChiTietNhiemVu, useDoiTrangThaiCaNhan, useGetDs, useGoNguoiThucHien, useSuaNhiemVu, useXoaNhiemVu, useXacNhanHoanThanh } from "@/hooks/use-nhiem-vu";
import { useGetDs as useDsChiSo } from "@/hooks/user-chi-so";
import { hienThiBieuThucDoc, taoChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";
import { usePermission } from "@/hooks/use-permission";
import { useQuyTrinhBoPhan } from "@/hooks/use-quy-trinh";
import { Plus } from "lucide-react";
import { useMemo, useState } from "react";
import type { KeyboardEvent } from "react";

const SO_DONG_MOI_TRANG = 10;
// Nhãn cho các mã bước của quy trình mẫu; bước tự tạo thì hiện nguyên mã
const NHAN_BUOC: Record<string, string> = { CHUA_LAM: "Chưa làm", DANG_LAM: "Đang làm", CHO_DUYET: "Chờ duyệt", HOAN_THANH: "Hoàn thành" };

function dinhDangNgay(ngay?: string | null) {
  if (!ngay) return "—";
  const date = new Date(ngay);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("vi-VN");
}

function BangNhiemVu({ data, isLoading, isError, onThuLai, onMoChiTiet, onSua, onXoa, onAnHien, dangCapNhatId, coQuyenTaiBoPhan, userId, xemCuaToi, onDoiTrangThai }: {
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
  userId?: string;
  xemCuaToi: boolean;
  onDoiTrangThai: (item: NhiemVuType) => void;
}) {
  const tieuDeCot = <TableHeader><TableRow><TableHead>Nhiệm vụ</TableHead><TableHead>Bộ phận</TableHead><TableHead>Ưu tiên</TableHead><TableHead>Hạn hoàn thành</TableHead><TableHead>{xemCuaToi ? "Trạng thái của bạn" : "Trạng thái"}</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>;
  if (isLoading) return <Table>{tieuDeCot}<TableBody>{Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => <TableRow key={index} className="h-11">{Array.from({ length: 6 }, (_, cot) => <TableCell key={cot} className="py-0"><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  if (isError) return <Table>{tieuDeCot}<TableBody><DongThongBao soCot={6}><div className="space-y-3"><p>Không thể tải danh sách nhiệm vụ.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></DongThongBao></TableBody></Table>;
  if (!data.length) return <Table>{tieuDeCot}<TableBody><DongThongBao soCot={6}>Chưa có nhiệm vụ phù hợp.</DongThongBao></TableBody></Table>;
  return <Table>{tieuDeCot}<TableBody>{data.map((item) => {
    const moChiTiet = () => onMoChiTiet(item);
    const xuLyPhim = (event: KeyboardEvent<HTMLTableRowElement>) => { if (event.target instanceof HTMLElement && event.target.closest("button")) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); moChiTiet(); } };
    const coQuyenSua = coQuyenTaiBoPhan(QUYEN.NHIEM_VU_SUA, item.boPhanQuanLyId);
    const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.NHIEM_VU_XOA, item.boPhanQuanLyId);
    const phanCuaToi = item.nguoiThucHien.find((n) => n.nguoiDungId === userId);
    const trangThai = xemCuaToi ? (phanCuaToi?.buocQuyTrinh ?? null) : item.buocQuyTrinh;
    return <TableRow key={item.id} className="h-11 cursor-pointer [&>td]:py-0" tabIndex={0} onClick={moChiTiet} onKeyDown={xuLyPhim} aria-label={`Mở nhiệm vụ ${item.tieuDe}`}>
      <TableCell className="max-w-sm leading-tight"><p className="truncate font-medium" title={item.tieuDe}>{item.tieuDe}</p><p className="font-mono text-xs text-muted-foreground">{item.ma}</p></TableCell>
      <TableCell>{item.boPhanQuanLy?.ten ?? "—"}</TableCell>
      <TableCell><Badge variant={MAU_UU_TIEN[item.mucUuTien]}>{NHAN_UU_TIEN[item.mucUuTien]}</Badge></TableCell>
      <TableCell className={item.hanHoanThanh && item.hanHoanThanh.slice(0, 10) < new Date().toLocaleDateString("sv-SE") && item.buocQuyTrinh?.ten !== "HOAN_THANH" ? "font-medium tabular-nums text-red-700" : "tabular-nums"}>{dinhDangNgay(item.hanHoanThanh)}</TableCell>
      <TableCell><span className="mr-2 inline-block size-2.5 rounded-full border" style={{ backgroundColor: trangThai?.mau ?? "transparent" }} />{trangThai ? (NHAN_BUOC[trangThai.ten] ?? trangThai.ten) : "Chưa có trạng thái"}{!item.coHieuLuc && <span className="text-muted-foreground"> (đã ẩn)</span>}</TableCell>
      <TableCell><div className="flex justify-end">
        <HopThaoTac tieuDe={item.tieuDe} thaoTac={[
          ...(phanCuaToi && item.coHieuLuc && !item.buocQuyTrinh?.laBuocCuoi ? [{ nhan: "Đổi trạng thái", onClick: () => onDoiTrangThai(item) }] : []),
          ...(coQuyenSua && !item.buocQuyTrinh?.laBuocCuoi ? [
            { nhan: "Sửa", onClick: () => onSua(item) },
            { nhan: item.coHieuLuc ? "Ẩn" : "Hiện", dangXuLy: dangCapNhatId === item.id, onClick: () => onAnHien(item) },
          ] : []),
          ...(coQuyenXoa ? [{ nhan: "Xóa", nguyHiem: true, onClick: () => onXoa(item) }] : []),
        ]} />
      </div></TableCell>
    </TableRow>;
  })}<DongTrong soDong={SO_DONG_MOI_TRANG - data.length} soCot={6} /></TableBody></Table>;
}

type BuocHienTai = { id: string; ten: string; mau?: string | null } | null;

function NhanTrangThai({ buoc, dsBuoc }: { buoc: BuocHienTai; dsBuoc?: BuocQuyTrinhType[] }) {
  const buocTrongQuyTrinh = dsBuoc?.find((item) => item.id === buoc?.id);
  const nhan = buoc ? (buocTrongQuyTrinh?.nhan ?? NHAN_BUOC[buoc.ten] ?? buoc.ten) : "Chưa có trạng thái";
  return <span className="inline-flex items-center gap-2"><span className="size-2.5 shrink-0 rounded-full border" style={{ backgroundColor: buocTrongQuyTrinh?.mau ?? buoc?.mau ?? "transparent" }} />{nhan}</span>;
}

function TrangThaiCaNhan({ nhiemVuId, buocHienTai, quyTrinh }: {
  nhiemVuId: string;
  buocHienTai: BuocHienTai;
  quyTrinh: ReturnType<typeof useQuyTrinhBoPhan>;
}) {
  const doiTrangThai = useDoiTrangThaiCaNhan(nhiemVuId);
  const { data, isLoading, isError, refetch } = quyTrinh;

  if (isLoading) return <Skeleton className="h-10 w-full" />;
  if (isError) return <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><NhanTrangThai buoc={buocHienTai} /><span className="text-destructive">Không thể tải quy trình.</span><Button type="button" variant="outline" size="sm" onClick={() => { void refetch(); }}>Thử lại</Button></div>;
  if (!data?.buoc.length) return <p className="text-sm text-muted-foreground">Quy trình chưa có bước nào.</p>;

  const buocHienTaiId = buocHienTai?.id ?? "";
  const idBuocDich = new Set(data.chuyenBuoc.filter((cb) => cb.tuBuocId === buocHienTaiId).map((cb) => cb.denBuocId));
  // Người chưa có bước nào thì backend cho chọn bước bất kỳ
  const dsLuaChon = buocHienTaiId ? data.buoc.filter((buoc) => buoc.id === buocHienTaiId || idBuocDich.has(buoc.id)) : data.buoc;

  return <div className="space-y-1">
    <Select aria-label="Trạng thái của bạn" value={buocHienTaiId} disabled={doiTrangThai.isPending} onValueChange={(buocQuyTrinhId) => { if (buocQuyTrinhId && buocQuyTrinhId !== buocHienTaiId) doiTrangThai.mutate({ buocQuyTrinhId }); }}>
      {!buocHienTaiId && <option value="">Chọn trạng thái</option>}
      {dsLuaChon.map((buoc) => <option key={buoc.id} value={buoc.id}>{buoc.nhan}</option>)}
    </Select>
    {!!buocHienTaiId && !idBuocDich.size && <p className="text-xs text-muted-foreground">Không có bước tiếp theo trong quy trình.</p>}
  </div>;
}

function DsNguoiThucHien({ data, nhiemVuId, coTheDoiTrangThai, quyTrinh, coTheGo, onGo }: {
  data: NhiemVuNguoiThucHienType[];
  nhiemVuId: string;
  coTheDoiTrangThai: boolean;
  quyTrinh: ReturnType<typeof useQuyTrinhBoPhan>;
  coTheGo: boolean;
  onGo: (nguoiDung: NhiemVuNguoiThucHienType["nguoiDung"]) => void;
}) {
  const { user: currentUser } = useAuth();

  if (!data.length) return <Card className="p-5 text-center text-sm text-muted-foreground">Chưa có người thực hiện.</Card>;
  return <div className="space-y-2">{data.map(({ nguoiDung, boPhan, buocQuyTrinh }) => {
    const laToi = nguoiDung.id === currentUser?.id;
    return <Card key={nguoiDung.id} className="space-y-2 p-3">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0"><p className="text-sm font-medium">{nguoiDung.ten}{laToi && <span className="font-normal text-muted-foreground"> (bạn)</span>}</p><p className="text-xs text-muted-foreground">{boPhan.ten}</p></div>
        {coTheGo && <Button type="button" variant="destructive" size="sm" className="shrink-0" onClick={() => onGo(nguoiDung)}>Gỡ</Button>}
      </div>
      {laToi && coTheDoiTrangThai
        ? <TrangThaiCaNhan nhiemVuId={nhiemVuId} buocHienTai={buocQuyTrinh} quyTrinh={quyTrinh} />
        : <p className="text-xs text-muted-foreground"><NhanTrangThai buoc={buocQuyTrinh} dsBuoc={quyTrinh.data?.buoc} /></p>}
    </Card>;
  })}</div>;
}

export default function QuanLyNhiemVu() {
  const { coQuyen, coQuyenTaiBoPhan } = usePermission();
  const { boPhanId } = useBoPhanDangChon();
  const { user } = useAuth();
  const duocTao = boPhanId ? coQuyenTaiBoPhan(QUYEN.NHIEM_VU_TAO, boPhanId) : coQuyen(QUYEN.NHIEM_VU_TAO);
  const [cuaToi, setCuaToi] = useState(false);
  const [xemKanban, setXemKanban] = useState(false);
  const [idDoiTrangThai, setIdDoiTrangThai] = useState<string | null>(null);
  const [tuKhoa, setTuKhoa] = useState("");
  const [mucUuTien, setMucUuTien] = useState("");
  const [trang, setTrang] = useState(1);
  const tuKhoaDebounce = useDebounce(tuKhoa, 400);
  const tuKhoaLoc = tuKhoaDebounce.trim() || undefined;
  // "Việc của tôi" bỏ qua bộ phận đang chọn
  const phamVi = cuaToi ? { cuaToi: true } : { boPhanQuanLyId: boPhanId || undefined };
  const mucUuTienLoc = (mucUuTien || undefined) as MucUuTien | undefined;
  const { data, isLoading, isError, refetch } = useGetDs({ tuKhoa: tuKhoaLoc, ...phamVi, mucUuTien: mucUuTienLoc, page: trang, limit: SO_DONG_MOI_TRANG });
  const { data: tongNhiemVu, isLoading: dangTaiTongNhiemVu } = useGetDs({ tuKhoa: tuKhoaLoc, ...phamVi, page: 1, limit: 1 });
  const { data: nhiemVuUuTienCao, isLoading: dangTaiNhiemVuUuTienCao } = useGetDs({ tuKhoa: tuKhoaLoc, ...phamVi, mucUuTien: MucUuTien.CAO, page: 1, limit: 1 });
  const { data: nhiemVuKhanCap, isLoading: dangTaiNhiemVuKhanCap } = useGetDs({ tuKhoa: tuKhoaLoc, ...phamVi, mucUuTien: MucUuTien.KHAN_CAP, page: 1, limit: 1 });
  // API giới hạn tối đa 100 dòng mỗi lần, nên 3 ô trạng thái đếm trên 100 nhiệm vụ đầu
  const { data: dsThongKe, isLoading: dangTaiThongKe } = useGetDs({ tuKhoa: tuKhoaLoc, ...phamVi, page: 1, limit: 100 });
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
  const quyTrinh = useQuyTrinhBoPhan(chiTiet?.boPhanQuanLyId ?? null);
  const xacNhanXong = useXacNhanHoanThanh(chiTietId ?? "");
  const hienKanban = cuaToi && xemKanban;
  // Lấy theo id từ danh sách để hộp đổi trạng thái hiện đúng bước sau khi tải lại
  const nhiemVuDoi = data?.data.find((item) => item.id === idDoiTrangThai);
  const quyTrinhDoi = useQuyTrinhBoPhan(nhiemVuDoi?.boPhanQuanLyId ?? null);
  // Đã xác nhận hoàn thành thì đóng nhiệm vụ, không còn thao tác nào làm lùi trạng thái
  const daHoanThanh = !!chiTiet?.buocQuyTrinh?.laBuocCuoi;
  const canXacNhan = !!chiTiet && chiTiet.coHieuLuc && !daHoanThanh && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_SUA, chiTiet.boPhanQuanLyId);
  const tatCaDaXong = !!chiTiet?.nguoiThucHien.length && chiTiet.nguoiThucHien.every((n) => n.buocQuyTrinh?.laBuocCuoi);

  const datLaiBoLoc = () => { setTuKhoa(""); setMucUuTien(""); setTrang(1); };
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

  const nhiemVuThongKe = dsThongKe?.data ?? [];
  const homNay = new Date().toLocaleDateString("sv-SE");
  // Trạng thái chung chỉ đổi lúc tạo và lúc xác nhận, nên đếm theo bước của từng người thực hiện.
  // "Việc của tôi" chỉ xét bước của mình; "Theo bộ phận" tính một lần nếu có ít nhất một người ở bước đó.
  const demTheoBuoc = (ma: string) => nhiemVuThongKe.filter((item) => item.nguoiThucHien.some((n) => n.buocQuyTrinh?.ten === ma && (!cuaToi || n.nguoiDungId === user?.id))).length;
  const soDangLam = demTheoBuoc("DANG_LAM");
  // Mọi người đã xong nhưng quản lý chưa bấm "Xác nhận hoàn thành"
  const soChoXacNhan = nhiemVuThongKe.filter((item) => !item.buocQuyTrinh?.laBuocCuoi && item.nguoiThucHien.length > 0 && item.nguoiThucHien.every((n) => n.buocQuyTrinh?.laBuocCuoi)).length;
  const dsQuaHan = nhiemVuThongKe.filter((item) => !!item.hanHoanThanh && item.hanHoanThanh.slice(0, 10) < homNay && item.buocQuyTrinh?.ten !== "HOAN_THANH");
  const tiLeDangLam = nhiemVuThongKe.length ? Math.round((soDangLam / nhiemVuThongKe.length) * 100) : 0;
  const phamViThongKe = (dsThongKe?.count ?? 0) > 100 ? "Tính trên 100 nhiệm vụ đầu" : undefined;

  return <section className="flex flex-1 flex-col gap-3 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-xl font-semibold">Nhiệm vụ</h1>
        <div role="group" aria-label="Phạm vi nhiệm vụ" className="flex gap-1 rounded-lg border border-border p-1">
          {[{ giaTri: false, nhan: "Theo bộ phận" }, { giaTri: true, nhan: "Việc của tôi" }].map((tab) => <Button key={tab.nhan} type="button" size="lg" variant={cuaToi === tab.giaTri ? "default" : "ghost"} aria-pressed={cuaToi === tab.giaTri} onClick={() => doiBoLoc(() => setCuaToi(tab.giaTri))}>{tab.nhan}</Button>)}
        </div>
        {cuaToi && <div role="group" aria-label="Kiểu xem" className="flex gap-1 rounded-lg border border-border p-1">
          {[{ giaTri: false, nhan: "Danh sách" }, { giaTri: true, nhan: "Kanban" }].map((kieu) => <Button key={kieu.nhan} type="button" size="lg" variant={xemKanban === kieu.giaTri ? "default" : "ghost"} aria-pressed={xemKanban === kieu.giaTri} onClick={() => setXemKanban(kieu.giaTri)}>{kieu.nhan}</Button>)}
        </div>}
      </div>
      {duocTao && !cuaToi && <Button type="button" size="lg" onClick={() => setMoDialogTao(true)}><Plus />Thêm nhiệm vụ</Button>}
    </div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <TheSoLieu nhan="Tổng nhiệm vụ" giaTri={tongNhiemVu?.count ?? 0} moTa={cuaToi ? "Được giao cho bạn, ở mọi bộ phận" : "Trong phạm vi bạn được xem"} isLoading={dangTaiTongNhiemVu} />
      <TheSoLieu nhan="Đang làm" giaTri={soDangLam} moTa={phamViThongKe ?? `Chiếm ${tiLeDangLam}%`} isLoading={dangTaiThongKe} />
      <TheSoLieu nhan="Chờ xác nhận" giaTri={soChoXacNhan} moTa={phamViThongKe ?? (soChoXacNhan ? "Cần xử lý" : "Không có việc chờ")} moTaClassName={soChoXacNhan ? "text-amber-700" : undefined} isLoading={dangTaiThongKe} />
      <TheSoLieu nhan="Quá hạn" giaTri={dsQuaHan.length} moTa={phamViThongKe ?? (dsQuaHan[0]?.ma || "Không có việc trễ")} moTaClassName={dsQuaHan.length ? "text-red-700" : undefined} isLoading={dangTaiThongKe} />
    </div>
    <div className="flex flex-wrap gap-2 border-b border-border pb-2">
      {[
        { giaTri: "", nhan: "Tất cả", soLuong: tongNhiemVu?.count },
        { giaTri: MucUuTien.CAO, nhan: "Ưu tiên cao", soLuong: nhiemVuUuTienCao?.count },
        { giaTri: MucUuTien.KHAN_CAP, nhan: "Khẩn cấp", soLuong: nhiemVuKhanCap?.count },
      ].map((tab) => <Button key={tab.nhan} type="button" variant={mucUuTien === tab.giaTri ? "default" : "ghost"} aria-pressed={mucUuTien === tab.giaTri} onClick={() => doiBoLoc(() => setMucUuTien(tab.giaTri))}>{tab.nhan} ({tab.soLuong ?? 0})</Button>)}
    </div>
    <div className="flex flex-wrap items-center gap-3"><Input aria-label="Tìm nhiệm vụ" className="min-w-48 flex-1 basis-full min-[1440px]:basis-64" placeholder="Tìm theo mã hoặc tiêu đề..." value={tuKhoa} onChange={(event) => doiBoLoc(() => setTuKhoa(event.target.value))} /><Select aria-label="Lọc theo ưu tiên" className="w-full shrink-0 sm:w-56" value={mucUuTien} onChange={(event) => doiBoLoc(() => setMucUuTien(event.target.value))}><option value="">Tất cả mức ưu tiên</option>{Object.entries(NHAN_UU_TIEN).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select><Button type="button" variant="ghost" size="lg" onClick={datLaiBoLoc}>Đặt lại bộ lọc</Button></div>
    {hienKanban ? <KanbanNhiemVu tuKhoa={tuKhoaLoc} mucUuTien={mucUuTienLoc} onMoChiTiet={setDangChon} /> : <>
      <div className="overflow-x-auto rounded-lg border border-border"><BangNhiemVu data={data?.data ?? []} isLoading={isLoading} isError={isError} onThuLai={() => { void refetch(); }} onMoChiTiet={setDangChon} onSua={(item) => setIdDangSua(item.id)} onXoa={setNhiemVuCanXoa} onAnHien={anHien} dangCapNhatId={dangCapNhatId} coQuyenTaiBoPhan={coQuyenTaiBoPhan} userId={user?.id} xemCuaToi={cuaToi} onDoiTrangThai={(item) => setIdDoiTrangThai(item.id)} /></div>
      <div className="flex flex-col gap-3 border-t pt-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between"><p>{data?.count ?? 0} nhiệm vụ</p><div className="flex items-center gap-2"><Button type="button" variant="outline" size="sm" disabled={trangHienTai <= 1 || isLoading || isError} onClick={() => setTrang(trangHienTai - 1)}>Trước</Button><span className="min-w-24 text-center">Trang {trangHienTai} / {tongSoTrang}</span><Button type="button" variant="outline" size="sm" disabled={trangHienTai >= tongSoTrang || isLoading || isError} onClick={() => setTrang(trangHienTai + 1)}>Sau</Button></div></div>
    </>}
    <Dialog open={!!nhiemVuDoi} onOpenChange={(open) => { if (!open) setIdDoiTrangThai(null); }}><DialogContent><DialogHeader><DialogTitle>Đổi trạng thái của bạn</DialogTitle><DialogDescription>{nhiemVuDoi?.tieuDe}</DialogDescription></DialogHeader>
      {nhiemVuDoi && <TrangThaiCaNhan key={nhiemVuDoi.id} nhiemVuId={nhiemVuDoi.id} buocHienTai={nhiemVuDoi.nguoiThucHien.find((n) => n.nguoiDungId === user?.id)?.buocQuyTrinh ?? null} quyTrinh={quyTrinhDoi} />}
    </DialogContent></Dialog>
    <DialogNhiemVu open={moDialogTao || !!idDangSua || moDialogCon} onOpenChange={(open) => { if (!open) { setMoDialogTao(false); setIdDangSua(null); setMoDialogCon(false); void refetch(); if (chiTietId) void taiLaiChiTiet(); } }} nhiemVuId={idDangSua} nhiemVuChaId={moDialogCon ? chiTiet?.id : null} boPhanMacDinhId={moDialogCon ? chiTiet?.boPhanQuanLyId : boPhanId || null} />
    <Dialog open={!!nhiemVuCanXoa} onOpenChange={(open) => { if (!open && !xoa.isPending) setNhiemVuCanXoa(null); }}><DialogContent><DialogHeader><DialogTitle>Xóa nhiệm vụ?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa nhiệm vụ “{nhiemVuCanXoa?.tieuDe}” không? Không thể xóa nếu nhiệm vụ đã chốt KPI, còn nhiệm vụ con hoặc có nhiệm vụ cha đã hoàn thành.</DialogDescription></DialogHeader><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setNhiemVuCanXoa(null)} disabled={xoa.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanXoa} disabled={xoa.isPending}>{xoa.isPending ? "Đang xóa..." : "Xóa nhiệm vụ"}</Button></div></DialogContent></Dialog>
    {chiTiet && <DialogGiaoNhiemVu open={moDialogGiao} onOpenChange={setMoDialogGiao} nhiemVuId={chiTiet.id} boPhanQuanLyId={chiTiet.boPhanQuanLyId} dsNguoiDaGiaoId={chiTiet.nguoiThucHien.map((item) => item.nguoiDung.id)} />}
    <Dialog open={!!nguoiCanGo} onOpenChange={(open) => { if (!open && !goNguoi.isPending) setNguoiCanGo(null); }}><DialogContent><DialogHeader><DialogTitle>Gỡ người thực hiện?</DialogTitle><DialogDescription>Bạn có chắc muốn gỡ “{nguoiCanGo?.ten}” khỏi nhiệm vụ này không? Người đã chốt KPI sẽ không thể gỡ.</DialogDescription></DialogHeader><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setNguoiCanGo(null)} disabled={goNguoi.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanGo} disabled={goNguoi.isPending}>{goNguoi.isPending ? "Đang gỡ..." : "Gỡ"}</Button></div></DialogContent></Dialog>
    <Sheet open={!!dangChon} onOpenChange={(open) => { if (!open) setDangChon(null); }}><SheetContent className="overflow-y-auto data-[side=right]:sm:max-w-xl"><SheetHeader className="border-b border-border pb-4 pr-12"><SheetTitle>{chiTiet?.tieuDe ?? dangChon?.tieuDe ?? "Chi tiết nhiệm vụ"}</SheetTitle><SheetDescription>{chiTiet?.ma ?? dangChon?.ma} · {chiTiet?.boPhanQuanLy?.ten ?? dangChon?.boPhanQuanLy?.ten ?? ""}</SheetDescription><p className="text-sm text-muted-foreground">Hạn hoàn thành: {dinhDangNgay(chiTiet?.hanHoanThanh ?? dangChon?.hanHoanThanh)}</p>
        {canXacNhan && (tatCaDaXong
          ? <Button type="button" size="lg" className="mt-3 self-start" disabled={xacNhanXong.isPending} onClick={() => xacNhanXong.mutate()}>{xacNhanXong.isPending ? "Đang xác nhận..." : "Xác nhận hoàn thành"}</Button>
          : <p className="mt-2 text-xs text-muted-foreground">Cần tất cả người thực hiện đạt bước cuối để xác nhận hoàn thành.</p>)}
      </SheetHeader>
      {dangTaiChiTiet ? <div className="space-y-3 px-4"><Skeleton className="h-16 w-full" /><Skeleton className="h-24 w-full" /><Skeleton className="h-20 w-full" /></div> : loiChiTiet ? <div className="px-4 text-sm text-muted-foreground"><p>Không thể tải chi tiết nhiệm vụ.</p><Button className="mt-3" type="button" variant="outline" size="sm" onClick={() => taiLaiChiTiet()}>Thử lại</Button></div> : chiTiet ? <div className="space-y-6 px-4 pb-6">
        <section className="grid gap-3 text-sm sm:grid-cols-2"><Card className="space-y-1 p-4"><h3 className="font-medium">Trạng thái</h3><p className="text-muted-foreground"><NhanTrangThai buoc={chiTiet.buocQuyTrinh} dsBuoc={quyTrinh.data?.buoc} /> · {chiTiet.coHieuLuc ? "Đang hiển thị" : "Đang ẩn"}</p></Card><Card className="space-y-1 p-4"><h3 className="font-medium">Mức ưu tiên</h3><p className="text-muted-foreground">{NHAN_UU_TIEN[chiTiet.mucUuTien]}</p></Card></section>
        <section className="space-y-2"><h3 className="font-medium">Mô tả</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{chiTiet.moTa || "Chưa có mô tả."}</p></section>
        <section className="space-y-2 border-t border-border pt-4"><h3 className="font-medium">KPI</h3><p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{chiTiet.moTaKpi || "Chưa có mô tả KPI."}</p>{chiTiet.congThuc && <p className="text-sm text-muted-foreground">Công thức: <code className="rounded bg-muted px-1.5 py-0.5">{hienThiBieuThucDoc(chiTiet.congThuc.bieuThuc, dsChiSo.filter((chiSo) => chiSo.boPhanId === chiTiet.boPhanQuanLyId))}</code></p>}</section>
        <MucChiSo key={chiTiet.id} nhiemVu={chiTiet} chiXem={!chiTiet.coHieuLuc || daHoanThanh} />
        <MucKetQuaChinh nhiemVu={chiTiet} chiXem={!chiTiet.coHieuLuc || daHoanThanh} />
        <MucVanBanCanCu nhiemVu={chiTiet} chiXem={!chiTiet.coHieuLuc || daHoanThanh} />
        {chiTiet.nhiemVuCha && <section className="space-y-1 border-t border-border pt-4"><h3 className="font-medium">Nhiệm vụ cha</h3><p className="text-sm text-muted-foreground">{chiTiet.nhiemVuCha.ma} · {chiTiet.nhiemVuCha.tieuDe}</p></section>}
        <section className="space-y-3 border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Nhiệm vụ con <span className="text-sm font-normal text-muted-foreground">({chiTiet.nhiemVuCon.length})</span></h3>{chiTiet.nhiemVuCha === null && !daHoanThanh && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_TAO, chiTiet.boPhanQuanLyId) && <Button type="button" variant="create" size="sm" onClick={() => setMoDialogCon(true)}><Plus />Thêm nhiệm vụ con</Button>}</div>{!chiTiet.nhiemVuCon.length ? <Card className="p-5 text-center text-sm text-muted-foreground">Chưa có nhiệm vụ con.</Card> : <div className="space-y-2">{chiTiet.nhiemVuCon.map((item) => <Card key={item.id} className="p-3"><p className="font-mono text-xs text-muted-foreground">{item.ma}</p><p className="text-sm font-medium">{item.tieuDe}</p></Card>)}</div>}</section>
        <section className="space-y-3 border-t border-border pt-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-medium">Người thực hiện <span className="text-sm font-normal text-muted-foreground">({chiTiet.nguoiThucHien.length})</span></h3>{chiTiet.coHieuLuc && !daHoanThanh && coQuyenGiao && <Button type="button" variant="create" size="sm" onClick={() => setMoDialogGiao(true)}><Plus />Giao việc</Button>}</div><DsNguoiThucHien data={chiTiet.nguoiThucHien} nhiemVuId={chiTiet.id} coTheDoiTrangThai={chiTiet.coHieuLuc && !daHoanThanh} quyTrinh={quyTrinh} coTheGo={coQuyenGiao && !daHoanThanh} onGo={setNguoiCanGo} /></section>
      </div> : null}
    </SheetContent></Sheet>
  </section>;
}
