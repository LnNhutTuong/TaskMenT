import { Button } from "@/components/ui/button";

type Props = { moTa: string; trang: number; soTrang: number; onDoiTrang: (trang: number) => void };

export function PhanTrang({ moTa, trang, soTrang, onDoiTrang }: Props) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
      <p>{moTa}</p>
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" disabled={trang <= 1} onClick={() => onDoiTrang(trang - 1)}>Trước</Button>
        <span className="min-w-24 text-center">Trang {trang} / {soTrang}</span>
        <Button type="button" variant="outline" size="sm" disabled={trang >= soTrang} onClick={() => onDoiTrang(trang + 1)}>Sau</Button>
      </div>
    </div>
  );
}
