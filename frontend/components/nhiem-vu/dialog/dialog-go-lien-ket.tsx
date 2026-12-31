"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Props = {
  open: boolean;
  tieuDe: string;
  moTa: string;
  dangGo: boolean;
  onDong: () => void;
  onXacNhan: () => void;
};

export default function DialogGoLienKet({ open, tieuDe, moTa, dangGo, onDong, onXacNhan }: Props) {
  return (
    <Dialog open={open} onOpenChange={(moMoi) => { if (!moMoi && !dangGo) onDong(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tieuDe}</DialogTitle>
          <DialogDescription>{moTa}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onDong} disabled={dangGo}>Hủy</Button>
          <Button type="button" variant="destructive" onClick={onXacNhan} disabled={dangGo}>{dangGo ? "Đang gỡ..." : "Gỡ liên kết"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
