"use client";

import { DongThongBao, DongTrong, SO_DONG_BANG } from "@/components/ui/bang-co-dinh";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";

type Props = {
  dsChiSo: ChiSoType[];
  isLoading: boolean;
  isError: boolean;
  onThuLai: () => void;
  onSua: (chiSo: ChiSoType) => void;
  onXoa: (chiSo: ChiSoType) => void;
  coQuyenTaiBoPhan: (maQuyen: MaQuyen, boPhanId?: string) => boolean;
};

export default function BangChiSo({ dsChiSo, isLoading, isError, onThuLai, onSua, onXoa, coQuyenTaiBoPhan }: Props) {
  const tieuDeCot = <TableHeader><TableRow><TableHead>Tên chỉ số</TableHead><TableHead>Nhóm</TableHead><TableHead>Đơn vị đo</TableHead><TableHead>Bộ phận</TableHead><TableHead className="text-center">Số lần dùng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>;

  if (isLoading) {
    return <Table>{tieuDeCot}<TableBody>{Array.from({ length: SO_DONG_BANG }, (_, row) => <TableRow key={row} className="h-11" aria-label="Đang tải danh sách chỉ số">{Array.from({ length: 6 }, (_, col) => <TableCell key={col} className="py-0"><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  }

  if (isError) {
    return <Table>{tieuDeCot}<TableBody><DongThongBao soCot={6}><div className="space-y-3"><p>Không thể tải danh sách chỉ số.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></DongThongBao></TableBody></Table>;
  }

  if (dsChiSo.length === 0) {
    return <Table>{tieuDeCot}<TableBody><DongThongBao soCot={6}>Chưa có chỉ số phù hợp.</DongThongBao></TableBody></Table>;
  }

  return (
    <Table>{tieuDeCot}<TableBody>
      {dsChiSo.map((chiSo) => {
        const soLanDung = chiSo._count?.giaTriChiSo ?? 0;
        const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.CHI_SO_XOA, chiSo.boPhanId);
        return <TableRow key={chiSo.id} className="h-11 [&>td]:py-0">
          <TableCell className="max-w-xs truncate font-medium" title={chiSo.ten}>{chiSo.ten}</TableCell>
          <TableCell><Badge variant="secondary" className={chiSo.nhom === "MUC_TIEU" ? "border-transparent bg-blue-100 text-blue-800 hover:bg-blue-100" : undefined}>{chiSo.nhom === "MUC_TIEU" ? "Mục tiêu" : "Kết quả"}</Badge></TableCell>
          <TableCell>{chiSo.donViDo || "—"}</TableCell>
          <TableCell>{chiSo.boPhan.ten}</TableCell>
          <TableCell className="text-center tabular-nums">{soLanDung}</TableCell>
          <TableCell><div className="flex justify-end">
            <HopThaoTac tieuDe={chiSo.ten} thaoTac={[
              ...(coQuyenTaiBoPhan(QUYEN.CHI_SO_SUA, chiSo.boPhanId) ? [{ nhan: "Sửa", onClick: () => onSua(chiSo) }] : []),
              ...(coQuyenXoa ? [{ nhan: "Xóa", nguyHiem: true, lyDoKhoa: soLanDung > 0 ? "Đang được dùng trong nhiệm vụ" : undefined, onClick: () => onXoa(chiSo) }] : []),
            ]} />
          </div></TableCell>
        </TableRow>;
      })}
      <DongTrong soDong={SO_DONG_BANG - dsChiSo.length} soCot={6} />
    </TableBody></Table>
  );
}
