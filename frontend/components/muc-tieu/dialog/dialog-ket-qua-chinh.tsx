"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSuaKetQuaChinh, useTaoKetQuaChinh } from "@/hooks/use-ket-qua-chinh";
import type { KetQuaChinhType, TaoKetQuaChinhBody } from "@/features/muc-tieu/type/muc-tieu.type";
import { ketQuaChinhSchema, type KetQuaChinhFormData } from "@/features/muc-tieu/schema/muc-tieu.schema";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mucTieuId: string;
  ketQuaDangSua?: KetQuaChinhType | null;
};

export default function DialogKetQuaChinh({ open, onOpenChange, mucTieuId, ketQuaDangSua }: Props) {
  const isEdit = !!ketQuaDangSua;
  const tao = useTaoKetQuaChinh();
  const sua = useSuaKetQuaChinh(ketQuaDangSua?.id ?? "");
  const form = useForm<KetQuaChinhFormData>({ resolver: zodResolver(ketQuaChinhSchema), defaultValues: { tieuDe: "", moTa: "", donViDo: "", giaTriBatDau: 0, giaTriMucTieu: 1 } });
  const { reset } = form;

  useEffect(() => {
    if (!open) return;
    reset(ketQuaDangSua ? {
      tieuDe: ketQuaDangSua.tieuDe,
      moTa: ketQuaDangSua.moTa ?? "",
      donViDo: ketQuaDangSua.donViDo ?? "",
      giaTriBatDau: ketQuaDangSua.giaTriBatDau,
      giaTriMucTieu: ketQuaDangSua.giaTriMucTieu,
    } : { tieuDe: "", moTa: "", donViDo: "", giaTriBatDau: 0, giaTriMucTieu: 1 });
  }, [ketQuaDangSua, open, reset]);

  const onSubmit = (values: KetQuaChinhFormData) => {
    const body: TaoKetQuaChinhBody = { mucTieuId, tieuDe: values.tieuDe, moTa: values.moTa || undefined, donViDo: values.donViDo || undefined, giaTriBatDau: values.giaTriBatDau, giaTriMucTieu: values.giaTriMucTieu };
    if (ketQuaDangSua) {
      sua.mutate({ tieuDe: body.tieuDe, moTa: values.moTa ?? "", donViDo: values.donViDo ?? "", giaTriBatDau: body.giaTriBatDau, giaTriMucTieu: body.giaTriMucTieu }, { onSuccess: () => onOpenChange(false) });
      return;
    }
    tao.mutate(body, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{isEdit ? "Sửa kết quả chính" : "Thêm kết quả chính"}</DialogTitle><DialogDescription>Nhập thông tin kết quả chính của mục tiêu.</DialogDescription></DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
          <FieldGroup>
            <Field><FieldLabel htmlFor="ket-qua-tieu-de">Tiêu đề</FieldLabel><Input id="ket-qua-tieu-de" {...form.register("tieuDe")} /><FieldError errors={[form.formState.errors.tieuDe]} /></Field>
            <Field><FieldLabel htmlFor="ket-qua-mo-ta">Mô tả</FieldLabel><textarea id="ket-qua-mo-ta" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...form.register("moTa")} /><FieldError errors={[form.formState.errors.moTa]} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field><FieldLabel htmlFor="ket-qua-gia-tri-bat-dau">Giá trị bắt đầu</FieldLabel><Input id="ket-qua-gia-tri-bat-dau" type="number" step="any" {...form.register("giaTriBatDau", { valueAsNumber: true })} /><FieldError errors={[form.formState.errors.giaTriBatDau]} /></Field>
              <Field><FieldLabel htmlFor="ket-qua-gia-tri-muc-tieu">Giá trị mục tiêu</FieldLabel><Input id="ket-qua-gia-tri-muc-tieu" type="number" step="any" {...form.register("giaTriMucTieu", { valueAsNumber: true })} /><FieldError errors={[form.formState.errors.giaTriMucTieu]} /></Field>
            </div>
            <Field><FieldLabel htmlFor="ket-qua-don-vi">Đơn vị đo</FieldLabel><Input id="ket-qua-don-vi" placeholder="%, bài báo, giờ" {...form.register("donViDo")} /><FieldError errors={[form.formState.errors.donViDo]} /></Field>
          </FieldGroup>
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={tao.isPending || sua.isPending}>Hủy</Button><Button type="submit" variant="create" disabled={tao.isPending || sua.isPending}>{tao.isPending || sua.isPending ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Thêm kết quả chính"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
