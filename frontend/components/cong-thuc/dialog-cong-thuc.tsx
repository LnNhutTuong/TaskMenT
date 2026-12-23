"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import { congThucSchema, chuyenDoiCongThucPayload, type CongThucFormData } from "@/features/cong-thuc/schema/cong-thuc.schema";
import type { CongThucType, TaoCongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useSuaCongThuc, useTaoCongThuc } from "@/hooks/use-cong-thuc";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm } from "react-hook-form";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; congThucDangSua?: CongThucType | null; boPhanIdMacDinh?: string };

export default function DialogCongThuc({ open, onOpenChange, congThucDangSua, boPhanIdMacDinh = "" }: Props) {
  const isEdit = !!congThucDangSua;
  const { data: cayBoPhan, isLoading, isError, refetch } = useCayBoPhan(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();
  const tao = useTaoCongThuc();
  const sua = useSuaCongThuc(congThucDangSua?.id ?? "");
  const form = useForm<CongThucFormData>({ resolver: zodResolver(congThucSchema), defaultValues: { boPhanId: "", ten: "", bieuThuc: "", bieuThucToiDa: "", moTa: "", capApDung: "NHIEM_VU" } });
  const { reset } = form;
  useEffect(() => {
    if (!open) return;
    reset(congThucDangSua ? { boPhanId: congThucDangSua.boPhanId, ten: congThucDangSua.ten, bieuThuc: congThucDangSua.bieuThuc, bieuThucToiDa: congThucDangSua.bieuThucToiDa ?? "", moTa: congThucDangSua.moTa ?? "", capApDung: congThucDangSua.capApDung } : { boPhanId: boPhanIdMacDinh, ten: "", bieuThuc: "", bieuThucToiDa: "", moTa: "", capApDung: "NHIEM_VU" });
  }, [boPhanIdMacDinh, congThucDangSua, open, reset]);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong && coQuyenTaiBoPhan(isEdit ? QUYEN.CONG_THUC_SUA : QUYEN.CONG_THUC_TAO, boPhan.id)), [cayBoPhan, coQuyenTaiBoPhan, isEdit]);

  const dongDialog = (value: boolean) => onOpenChange(value);
  const onSubmit = (values: CongThucFormData) => {
    const payload = chuyenDoiCongThucPayload(values);
    if (congThucDangSua) {
      sua.mutate({ ten: payload.ten, bieuThuc: payload.bieuThuc, bieuThucToiDa: payload.bieuThucToiDa, moTa: payload.moTa || undefined, capApDung: payload.capApDung }, { onSuccess: () => dongDialog(false) });
      return;
    }
    const body: TaoCongThucType = { ...payload, moTa: payload.moTa || undefined };
    tao.mutate(body, { onSuccess: () => dongDialog(false) });
  };
  const dangLuu = tao.isPending || sua.isPending;

  return <Dialog open={open} onOpenChange={dongDialog}><DialogContent>
    <DialogHeader><DialogTitle>{isEdit ? "Sửa công thức" : "Thêm công thức"}</DialogTitle><DialogDescription>Nhập thông tin công thức KPI cho bộ phận.</DialogDescription></DialogHeader>
    {isLoading || dangTaiQuyen ? <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-20 w-full" /><Skeleton className="h-10 w-full" /></div> : isError ? <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => refetch()}>Tải lại</Button></div> : (
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5"><FieldGroup>
        <Field><FieldLabel htmlFor="cong-thuc-bo-phan">Bộ phận</FieldLabel><Controller control={form.control} name="boPhanId" render={({ field }) => <Select id="cong-thuc-bo-phan" name={field.name} value={field.value} onChange={(event) => field.onChange(event.target.value)} onBlur={field.onBlur} ref={field.ref} disabled={isEdit} className="border-input bg-background text-foreground"><option value="">Chọn bộ phận</option>{dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}</Select>} /><FieldError errors={[form.formState.errors.boPhanId]} /></Field>
        <Field><FieldLabel htmlFor="cong-thuc-ten">Tên công thức</FieldLabel><Input id="cong-thuc-ten" {...form.register("ten")} /><FieldError errors={[form.formState.errors.ten]} /></Field>
        <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc">Biểu thức</FieldLabel><textarea id="cong-thuc-bieu-thuc" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground" {...form.register("bieuThuc")} /><p className="text-xs text-muted-foreground">Hàm hỗ trợ: min, max, abs, round, floor, ceil, sqrt, pow; điều kiện dạng a &gt; b ? x : y.</p><button type="button" className="text-left text-xs text-primary underline-offset-4 hover:underline" onClick={() => form.setValue("bieuThuc", "diem_chuan * min(thuc_te / muc_tieu, 1)", { shouldDirty: true, shouldValidate: true })}>Chèn ví dụ: diem_chuan * min(thuc_te / muc_tieu, 1)</button><FieldError errors={[form.formState.errors.bieuThuc]} /></Field>
        <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc-toi-da">Biểu thức tối đa (tùy chọn)</FieldLabel><Input id="cong-thuc-bieu-thuc-toi-da" className="font-mono" {...form.register("bieuThucToiDa")} /><FieldError errors={[form.formState.errors.bieuThucToiDa]} /></Field>
        <Field><FieldLabel htmlFor="cong-thuc-cap">Cấp áp dụng</FieldLabel><Controller control={form.control} name="capApDung" render={({ field }) => <Select id="cong-thuc-cap" name={field.name} value={field.value} onChange={(event) => field.onChange(event.target.value)} onBlur={field.onBlur} ref={field.ref}><option value="NHIEM_VU">Nhiệm vụ</option><option value="KY">Kỳ</option></Select>} /><FieldError errors={[form.formState.errors.capApDung]} /></Field>
        <Field><FieldLabel htmlFor="cong-thuc-mo-ta">Mô tả</FieldLabel><textarea id="cong-thuc-mo-ta" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...form.register("moTa")} /><FieldError errors={[form.formState.errors.moTa]} /></Field>
        {isEdit && <p className="text-xs text-muted-foreground">Sửa biểu thức sẽ tự tăng phiên bản công thức.</p>}
      </FieldGroup><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => dongDialog(false)} disabled={dangLuu}>Hủy</Button><Button type="submit" variant="create" disabled={dangLuu}>{dangLuu ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Thêm công thức"}</Button></div></form>
    )}
  </DialogContent></Dialog>;
}
