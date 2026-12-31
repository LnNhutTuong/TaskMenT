"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import { mucTieuSchema, type MucTieuFormData } from "@/features/muc-tieu/schema/muc-tieu.schema";
import type { MucTieuType, TaoMucTieuBody } from "@/features/muc-tieu/type/muc-tieu.type";
import { useSuaMucTieu, useTaoMucTieu } from "@/hooks/use-muc-tieu";
import { useCayBoPhan as useCayBoPhanHook } from "@/hooks/use-bo-phan";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mucTieuDangSua?: MucTieuType | null;
  boPhanIdMacDinh?: string;
};

function layNgay(ngay?: string | number | null) {
  if (!ngay) return "";
  const date = new Date(ngay);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export default function DialogMucTieu({ open, onOpenChange, mucTieuDangSua, boPhanIdMacDinh = "" }: Props) {
  const isEdit = !!mucTieuDangSua;
  const { data: cayBoPhan, isLoading, isError, refetch } = useCayBoPhanHook(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();
  const tao = useTaoMucTieu();
  const sua = useSuaMucTieu(mucTieuDangSua?.id ?? "");
  const form = useForm<MucTieuFormData>({ resolver: zodResolver(mucTieuSchema), defaultValues: { boPhanId: "", tieuDe: "", moTa: "", ngayBatDau: "", ngayKetThuc: "" } });
  const { reset } = form;

  useEffect(() => {
    if (!open) return;
    reset(mucTieuDangSua ? {
      boPhanId: mucTieuDangSua.boPhanId,
      tieuDe: mucTieuDangSua.tieuDe,
      moTa: mucTieuDangSua.moTa ?? "",
      ngayBatDau: layNgay(mucTieuDangSua.ngayBatDau),
      ngayKetThuc: layNgay(mucTieuDangSua.ngayKetThuc),
    } : { boPhanId: boPhanIdMacDinh, tieuDe: "", moTa: "", ngayBatDau: "", ngayKetThuc: "" });
  }, [boPhanIdMacDinh, mucTieuDangSua, open, reset]);

  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((bp) => !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.MUC_TIEU_TAO, bp.id)), [cayBoPhan, coQuyenTaiBoPhan]);

  const onSubmit = (giaTri: MucTieuFormData) => {
    const body: TaoMucTieuBody = {
      ...giaTri,
      moTa: giaTri.moTa || undefined,
      ngayBatDau: giaTri.ngayBatDau || undefined,
      ngayKetThuc: giaTri.ngayKetThuc || undefined,
    };
    if (mucTieuDangSua) {
      sua.mutate({ tieuDe: body.tieuDe, moTa: giaTri.moTa ?? "", ngayBatDau: giaTri.ngayBatDau || null, ngayKetThuc: giaTri.ngayKetThuc || null }, { onSuccess: () => onOpenChange(false) });
      return;
    }
    tao.mutate(body, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa mục tiêu" : "Thêm mục tiêu"}</DialogTitle>
          <DialogDescription>Nhập thông tin mục tiêu cho bộ phận.</DialogDescription>
        </DialogHeader>
        {isLoading || dangTaiQuyen ? (
          <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-24 w-full" /><div className="grid grid-cols-2 gap-4"><Skeleton className="h-10" /><Skeleton className="h-10" /></div></div>
        ) : isError ? (
          <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => refetch()}>Tải lại</Button></div>
        ) : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FieldGroup>
              <Field><FieldLabel htmlFor="muc-tieu-bo-phan">Bộ phận</FieldLabel><Controller control={form.control} name="boPhanId" render={({ field }) => <Select id="muc-tieu-bo-phan" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref} disabled={isEdit || !!boPhanIdMacDinh} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"><option value="">Chọn bộ phận</option>{dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}</Select>} /><FieldError errors={[form.formState.errors.boPhanId]} /></Field>
              <Field><FieldLabel htmlFor="muc-tieu-tieu-de">Tiêu đề</FieldLabel><Input id="muc-tieu-tieu-de" {...form.register("tieuDe")} /><FieldError errors={[form.formState.errors.tieuDe]} /></Field>
              <Field><FieldLabel htmlFor="muc-tieu-mo-ta">Mô tả</FieldLabel><textarea id="muc-tieu-mo-ta" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...form.register("moTa")} /><FieldError errors={[form.formState.errors.moTa]} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field><FieldLabel htmlFor="muc-tieu-ngay-bat-dau">Ngày bắt đầu</FieldLabel><Input id="muc-tieu-ngay-bat-dau" type="date" {...form.register("ngayBatDau")} /><FieldError errors={[form.formState.errors.ngayBatDau]} /></Field>
                <Field><FieldLabel htmlFor="muc-tieu-ngay-ket-thuc">Ngày kết thúc</FieldLabel><Input id="muc-tieu-ngay-ket-thuc" type="date" {...form.register("ngayKetThuc")} /><FieldError errors={[form.formState.errors.ngayKetThuc]} /></Field>
              </div>
            </FieldGroup>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={tao.isPending || sua.isPending}>Hủy</Button><Button type="submit" variant="create" disabled={tao.isPending || sua.isPending}>{tao.isPending || sua.isPending ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Thêm mục tiêu"}</Button></div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
