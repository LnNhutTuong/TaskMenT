"use client";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";

const SO_DONG_SKELETON = 10;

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
  if (isLoading) {
    return <Table><TableHeader><TableRow><TableHead>Tên chỉ số</TableHead><TableHead>Khóa</TableHead><TableHead>Nhóm</TableHead><TableHead>Đơn vị đo</TableHead><TableHead>Bộ phận</TableHead><TableHead className="text-center">Số lần dùng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>{Array.from({ length: SO_DONG_SKELETON }, (_, row) => <TableRow key={row} aria-label="Đang tải danh sách chỉ số">{Array.from({ length: 7 }, (_, col) => <TableCell key={col}><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  }

  if (isError) {
    return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center"><div className="space-y-3 text-sm text-muted-foreground"><p>Không thể tải danh sách chỉ số.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></TableCell></TableRow></TableBody></Table>;
  }

  if (dsChiSo.length === 0) {
    return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center text-sm text-muted-foreground">Chưa có chỉ số phù hợp.</TableCell></TableRow></TableBody></Table>;
  }

  return (
    <Table><TableHeader><TableRow><TableHead>Tên chỉ số</TableHead><TableHead>Khóa</TableHead><TableHead>Nhóm</TableHead><TableHead>Đơn vị đo</TableHead><TableHead>Bộ phận</TableHead><TableHead className="text-center">Số lần dùng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader><TableBody>
      {dsChiSo.map((chiSo) => {
        const soLanDung = chiSo._count?.giaTriChiSo ?? 0;
        const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.CHI_SO_XOA, chiSo.boPhanId);
        return <TableRow key={chiSo.id}>
          <TableCell className="max-w-sm whitespace-normal font-medium">{chiSo.ten}</TableCell>
          <TableCell><code className="rounded bg-muted px-1.5 py-0.5 text-xs">{chiSo.khoa}</code></TableCell>
          <TableCell><span className={chiSo.nhom === "MUC_TIEU" ? "inline-flex rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary" : "inline-flex rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground"}>{chiSo.nhom === "MUC_TIEU" ? "Mục tiêu" : "Kết quả"}</span></TableCell>
          <TableCell>{chiSo.donViDo || "—"}</TableCell>
          <TableCell>{chiSo.boPhan.ten}</TableCell>
          <TableCell className="text-center tabular-nums">{soLanDung}</TableCell>
          <TableCell className="text-right"><div className="flex justify-end gap-2">
            {coQuyenTaiBoPhan(QUYEN.CHI_SO_SUA, chiSo.boPhanId) && <Button type="button" variant="outline" size="sm" onClick={() => onSua(chiSo)}>Sửa</Button>}
            {coQuyenXoa && (soLanDung > 0 ? <Tooltip><TooltipTrigger render={<span className="inline-flex" />}><Button type="button" variant="destructive" size="sm" disabled>Xóa</Button></TooltipTrigger><TooltipContent>Đang được dùng trong nhiệm vụ</TooltipContent></Tooltip> : <Button type="button" variant="destructive" size="sm" onClick={() => onXoa(chiSo)}>Xóa</Button>)}
          </div></TableCell>
        </TableRow>;
      })}
    </TableBody></Table>
  );
}
