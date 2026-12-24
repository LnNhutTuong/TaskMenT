"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { KetQuaChinhType } from "@/features/muc-tieu/type/muc-tieu.type";
import { taoCapNhatTienDoSchema } from "@/features/muc-tieu/schema/muc-tieu.schema";
import { useCapNhatTienDo } from "@/hooks/use-ket-qua-chinh";
import { dinhDangGiaTriTienDo, layMauTienDo } from "@/utils/muc-tieu/mau-tien-do";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ketQua: KetQuaChinhType | null;
};

type FormValues = {
  giaTriHienTai: number;
};

export default function DialogCapNhatTienDo({ open, onOpenChange, ketQua }: Props) {
  const schema = useMemo(
    () => taoCapNhatTienDoSchema(ketQua?.giaTriBatDau ?? 0, ketQua?.giaTriMucTieu ?? 0),
    [ketQua?.giaTriBatDau, ketQua?.giaTriMucTieu],
  );
  const capNhatTienDo = useCapNhatTienDo(ketQua?.id ?? "");
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { giaTriHienTai: ketQua?.giaTriHienTai ?? 0 },
  });
  const giaTriHienTai = useWatch({ control: form.control, name: "giaTriHienTai" });
  const tienDoXemTruoc = useMemo(() => {
    if (!ketQua || ketQua.giaTriBatDau === ketQua.giaTriMucTieu || !Number.isFinite(giaTriHienTai)) return 0;
    const tienDo = ((giaTriHienTai - ketQua.giaTriBatDau) / (ketQua.giaTriMucTieu - ketQua.giaTriBatDau)) * 100;
    return Math.max(0, Math.round(tienDo * 100) / 100);
  }, [giaTriHienTai, ketQua]);

  const mauTienDoXemTruoc = layMauTienDo(tienDoXemTruoc);

  useEffect(() => {
    if (open && ketQua) form.reset({ giaTriHienTai: ketQua.giaTriHienTai });
  }, [form, ketQua, open]);

  const onSubmit = (values: FormValues) => {
    if (!ketQua) return;
    capNhatTienDo.mutate({ giaTriHienTai: values.giaTriHienTai }, { onSuccess: () => onOpenChange(false) });
  };

  if (!ketQua) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cập nhật tiến độ</DialogTitle>
          <DialogDescription>Nhập giá trị hiện tại của kết quả chính.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
          <div>
            <p className="font-medium">{ketQua.tieuDe}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {dinhDangGiaTriTienDo(ketQua.giaTriBatDau)} <span className="px-1">→</span> {dinhDangGiaTriTienDo(ketQua.giaTriMucTieu)}{ketQua.donViDo ? ` ${ketQua.donViDo}` : ""}
            </p>
          </div>
          <div className="space-y-2" aria-live="polite">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tiến độ xem trước</span>
              <span className={`tabular-nums ${mauTienDoXemTruoc.nhan}`}>{dinhDangGiaTriTienDo(tienDoXemTruoc)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Tiến độ xem trước" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, tienDoXemTruoc)} aria-valuetext={`${dinhDangGiaTriTienDo(tienDoXemTruoc)}%`}>
              <div className={`h-full rounded-full transition-[width] ${mauTienDoXemTruoc.thanh}`} style={{ width: `${Math.min(100, tienDoXemTruoc)}%` }} />
            </div>
          </div>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <Field>
            <FieldLabel htmlFor="gia-tri-hien-tai">Giá trị hiện tại</FieldLabel>
            <Input id="gia-tri-hien-tai" type="number" step="any" {...form.register("giaTriHienTai", { valueAsNumber: true })} />
            <FieldError errors={[form.formState.errors.giaTriHienTai]} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={capNhatTienDo.isPending} onClick={() => onOpenChange(false)}>Hủy</Button>
            <Button type="submit" variant="create" disabled={capNhatTienDo.isPending}>{capNhatTienDo.isPending ? "Đang lưu..." : "Cập nhật tiến độ"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
