"use client";

import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Ellipsis } from "lucide-react";

export type ThaoTac = {
  nhan: string;
  onClick: () => void;
  nguyHiem?: boolean;
  /** Có lý do thì mục bị khóa và hiện lý do bên dưới. */
  lyDoKhoa?: string;
  dangXuLy?: boolean;
};

/** Nút ⋯ mở menu nhỏ ngay tại chỗ; hộp thoại chỉ hiện sau khi chọn một hành động. */
export function HopThaoTac({ tieuDe, thaoTac }: { tieuDe: string; thaoTac: ThaoTac[] }) {
  if (!thaoTac.length) return null;

  return (
    // Chặn sự kiện nổi lên dòng của bảng (kể cả từ menu trong portal)
    <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon" aria-label={`Thao tác: ${tieuDe}`} />}>
          <Ellipsis />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          {thaoTac.map((muc) => (
            <DropdownMenuItem
              key={muc.nhan}
              variant={muc.nguyHiem ? "destructive" : "default"}
              className="min-h-9 cursor-pointer flex-col items-start justify-center px-3"
              disabled={!!muc.lyDoKhoa || muc.dangXuLy}
              onClick={muc.onClick}
            >
              {muc.nhan}
              {muc.lyDoKhoa && <span className="whitespace-normal text-xs">{muc.lyDoKhoa}</span>}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
