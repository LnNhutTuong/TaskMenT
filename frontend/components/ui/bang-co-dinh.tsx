import type { ReactNode } from "react";
import { TableCell, TableRow } from "@/components/ui/table";

export const SO_DONG_BANG = 10;

/** Dòng trống để bảng luôn cao đủ 10 dòng. */
export function DongTrong({ soDong, soCot }: { soDong: number; soCot: number }) {
  return Array.from({ length: Math.max(0, soDong) }, (_, index) => (
    <TableRow key={`dong-trong-${index}`} aria-hidden="true" className="h-11 border-0 hover:bg-transparent">
      <TableCell colSpan={soCot} className="p-0" />
    </TableRow>
  ));
}

/** Thông báo rỗng/lỗi, chiếm đúng chiều cao 10 dòng. */
export function DongThongBao({ soCot, children }: { soCot: number; children: ReactNode }) {
  return (
    <TableRow className="h-[27.5rem] hover:bg-transparent">
      <TableCell colSpan={soCot} className="text-center text-sm text-muted-foreground">{children}</TableCell>
    </TableRow>
  );
}
