"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { QUYEN, type MaQuyen } from "@/constants/quyen";
import type { CongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import type { ChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";
import { hienThiBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";

const SO_DONG_SKELETON = 8;

type Props = {
  dsCongThuc: CongThucType[];
  dsChiSo: ChiSoBieuThuc[];
  isLoading: boolean;
  isError: boolean;
  onThuLai: () => void;
  onSua: (congThuc: CongThucType) => void;
  onXoa: (congThuc: CongThucType) => void;
  coQuyenTaiBoPhan: (maQuyen: MaQuyen, boPhanId?: string) => boolean;
};

const TieuDeBang = () => <TableHeader><TableRow><TableHead>Tên công thức</TableHead><TableHead>Biểu thức</TableHead><TableHead>Cấp áp dụng</TableHead><TableHead>Phiên bản</TableHead><TableHead>Bộ phận</TableHead><TableHead className="text-center">Đang dùng</TableHead><TableHead className="text-right">Thao tác</TableHead></TableRow></TableHeader>;

export default function BangCongThuc({ dsCongThuc, dsChiSo, isLoading, isError, onThuLai, onSua, onXoa, coQuyenTaiBoPhan }: Props) {
  if (isLoading) return <Table><TieuDeBang /><TableBody>{Array.from({ length: SO_DONG_SKELETON }, (_, row) => <TableRow key={row} aria-label="Đang tải danh sách công thức">{Array.from({ length: 7 }, (_, col) => <TableCell key={col}><Skeleton className="h-4 w-24" /></TableCell>)}</TableRow>)}</TableBody></Table>;
  if (isError) return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center"><div className="space-y-3 text-sm text-muted-foreground"><p>Không thể tải danh sách công thức.</p><Button type="button" variant="outline" onClick={onThuLai}>Thử lại</Button></div></TableCell></TableRow></TableBody></Table>;
  if (dsCongThuc.length === 0) return <Table><TableBody><TableRow><TableCell colSpan={7} className="h-40 text-center text-sm text-muted-foreground">Chưa có công thức phù hợp.</TableCell></TableRow></TableBody></Table>;

  return <Table><TieuDeBang /><TableBody>{dsCongThuc.map((congThuc) => {
    const soLanDung = (congThuc._count?.nhiemVu ?? 0) + (congThuc._count?.cauHinhKy ?? 0);
    const coQuyenXoa = coQuyenTaiBoPhan(QUYEN.CONG_THUC_XOA, congThuc.boPhanId);
    return <TableRow key={congThuc.id}>
      <TableCell className="max-w-xs whitespace-normal font-medium">{congThuc.ten}</TableCell>
      <TableCell className="max-w-md whitespace-normal"><code className="break-words rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{congThuc.capApDung === "NHIEM_VU" ? hienThiBieuThuc(congThuc.bieuThuc, dsChiSo.filter((chiSo) => chiSo.boPhanId === congThuc.boPhanId)) : congThuc.bieuThuc}</code></TableCell>
      <TableCell><Badge variant={congThuc.capApDung === "NHIEM_VU" ? "default" : "secondary"}>{congThuc.capApDung === "NHIEM_VU" ? "Nhiệm vụ" : "Kỳ"}</Badge></TableCell>
      <TableCell className="tabular-nums">v{congThuc.phienBan}</TableCell><TableCell>{congThuc.boPhan.ten}</TableCell><TableCell className="text-center tabular-nums">{soLanDung}</TableCell>
      <TableCell className="text-right"><div className="flex justify-end gap-2">
        {coQuyenTaiBoPhan(QUYEN.CONG_THUC_SUA, congThuc.boPhanId) && <Button type="button" variant="outline" size="sm" onClick={() => onSua(congThuc)}>Sửa</Button>}
        {coQuyenXoa && (soLanDung > 0 ? <Tooltip><TooltipTrigger render={<span className="inline-flex" />}><Button type="button" variant="destructive" size="sm" disabled>Xóa</Button></TooltipTrigger><TooltipContent>Không thể xóa vì công thức đang được sử dụng</TooltipContent></Tooltip> : <Button type="button" variant="destructive" size="sm" onClick={() => onXoa(congThuc)}>Xóa</Button>)}
      </div></TableCell>
    </TableRow>;
  })}</TableBody></Table>;
}
