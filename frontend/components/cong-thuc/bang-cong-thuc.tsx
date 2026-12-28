"use client";

import { DongThongBao, DongTrong, SO_DONG_BANG } from "@/components/ui/bang-co-dinh";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import type { CongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import type { ChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";
import { hienThiBieuThucGon, nhanDienMauCongThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";

type Props = {
  dsCongThuc: CongThucType[];
  dsChiSo: ChiSoBieuThuc[];
  isLoading: boolean;
  isError: boolean;
  onThuLai: () => void;
  onXem: (congThuc: CongThucType) => void;
  onSua: (congThuc: CongThucType) => void;
  onXoa: (congThuc: CongThucType) => void;
  coQuyenTaiBoPhan: (maQuyen: MaQuyen, boPhanId?: string) => boolean;
};

const TieuDeBang = () => <TableHeader><TableRow><TableHead>Tên công thức</TableHead><TableHead className="w-[36%]">Cách tính điểm</TableHead><TableHead>Cấp áp dụng</TableHead><TableHead>Phiên bản</TableHead><TableHead>Bộ phận</TableHead><TableHead className="text-center">Đang dùng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>;

function CachTinhDiem({ congThuc, dsChiSo }: { congThuc: CongThucType; dsChiSo: ChiSoBieuThuc[] }) {
  const dsChiSoBoPhan = dsChiSo.filter((chiSo) => chiSo.boPhanId === congThuc.boPhanId);
  const mau = congThuc.capApDung === "NHIEM_VU" ? nhanDienMauCongThuc(congThuc, dsChiSoBoPhan) : null;

  if (!mau) {
    const bieuThuc = hienThiBieuThucGon(congThuc, dsChiSo);
    return <p className="line-clamp-2 break-words leading-5" title={bieuThuc}>{bieuThuc}</p>;
  }

  const tenChiSo = (id: string) => dsChiSoBoPhan.find((chiSo) => chiSo.id === id)?.ten;
  const tieuDe = mau.kieu === "TY_LE_MUC_TIEU" ? "Theo tỷ lệ đạt mục tiêu" : "Đạt hoặc không đạt";
  const chiTiet = mau.kieu === "TY_LE_MUC_TIEU" ? `${tenChiSo(mau.ketQuaChiSoId)} ÷ ${tenChiSo(mau.mucTieuChiSoId)}` : tenChiSo(mau.ketQuaChiSoId);

  return <div className="leading-5" title={`${tieuDe}: ${chiTiet}`}>
    <p className="truncate">{tieuDe}, tối đa {mau.diemToiDa} điểm</p>
    <p className="truncate text-xs leading-4 text-muted-foreground">{chiTiet}</p>
  </div>;
}

export default function BangCongThuc({ dsCongThuc, dsChiSo, isLoading, isError, onThuLai, onXem, onSua, onXoa, coQuyenTaiBoPhan }: Props) {
  if (isLoading) return <Table><TieuDeBang /><TableBody>{Array.from({ length: SO_DONG_BANG }, (_, row) => <TableRow key={row} className="h-11" aria-label="Đang tải danh sách công thức">{Array.from({ length: 7 }, (_, col) => <TableCell key={col} className="py-0"><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  if (isError) return <Table><TieuDeBang /><TableBody><DongThongBao soCot={7}><div className="space-y-3"><p>Không thể tải danh sách công thức.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></DongThongBao></TableBody></Table>;
  if (dsCongThuc.length === 0) return <Table><TieuDeBang /><TableBody><DongThongBao soCot={7}>Chưa có công thức phù hợp.</DongThongBao></TableBody></Table>;

  return <Table><TieuDeBang /><TableBody>{dsCongThuc.map((congThuc) => {
    const soLanDung = (congThuc._count?.nhiemVu ?? 0) + (congThuc._count?.cauHinhKy ?? 0);
    const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.CONG_THUC_XOA, congThuc.boPhanId);
    return <TableRow key={congThuc.id} className="h-11 [&>td]:py-0">
      <TableCell className="max-w-56 truncate font-medium" title={congThuc.ten}>{congThuc.ten}</TableCell>
      <TableCell className="w-[36%] max-w-0 whitespace-normal"><CachTinhDiem congThuc={congThuc} dsChiSo={dsChiSo} /></TableCell>
      <TableCell><Badge variant="secondary" className={congThuc.capApDung === "NHIEM_VU" ? "whitespace-nowrap border-transparent bg-blue-100 text-blue-800 hover:bg-blue-100" : "whitespace-nowrap"}>{congThuc.capApDung === "NHIEM_VU" ? "Nhiệm vụ" : "Kỳ"}</Badge></TableCell>
      <TableCell className="tabular-nums">v{congThuc.phienBan}</TableCell><TableCell>{congThuc.boPhan.ten}</TableCell><TableCell className="text-center tabular-nums">{soLanDung}</TableCell>
      <TableCell><div className="flex justify-end">
        <HopThaoTac tieuDe={congThuc.ten} thaoTac={[
          { nhan: "Xem biểu thức", onClick: () => onXem(congThuc) },
          ...(coQuyenTaiBoPhan(QUYEN.CONG_THUC_SUA, congThuc.boPhanId) ? [{ nhan: "Sửa", onClick: () => onSua(congThuc) }] : []),
          ...(coQuyenXoa ? [{ nhan: "Xóa", nguyHiem: true, lyDoKhoa: soLanDung > 0 ? "Không thể xóa vì công thức đang được sử dụng" : undefined, onClick: () => onXoa(congThuc) }] : []),
        ]} />
      </div></TableCell>
    </TableRow>;
  })}<DongTrong soDong={SO_DONG_BANG - dsCongThuc.length} soCot={7} /></TableBody></Table>;
}
