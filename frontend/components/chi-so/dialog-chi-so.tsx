"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import { chiSoSchema, type ChiSoFormData } from "@/features/chi-so/schema/chi-so.zod";
import type { ChiSoType, TaoChiSoBody } from "@/features/chi-so/type/chí-so.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useSuaChiSo, useTaoChiSo } from "@/hooks/user-chi-so";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { boDau } from "@/utils/xu-ly-chuoi";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo, useState, type ChangeEvent } from "react";
import { Controller, useForm } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  chiSoDangSua?: ChiSoType | null;
  boPhanIdMacDinh?: string;
};

export default function DialogChiSo({ open, onOpenChange, chiSoDangSua, boPhanIdMacDinh = "" }: Props) {
  const isEdit = !!chiSoDangSua;
  const { data: cayBoPhan, isLoading, isError, refetch } = useCayBoPhan(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();
  const [daSuaKhoaTay, setDaSuaKhoaTay] = useState(false);
  const tao = useTaoChiSo();
  const sua = useSuaChiSo(chiSoDangSua?.id ?? "");
  const form = useForm<ChiSoFormData>({ resolver: zodResolver(chiSoSchema), defaultValues: { boPhanId: "", khoa: "", ten: "", moTa: "", donViDo: "", nhom: "MUC_TIEU" } });
  const { reset } = form;

  useEffect(() => {
    if (!open) return;
    reset(chiSoDangSua ? {
      boPhanId: chiSoDangSua.boPhanId,
      khoa: chiSoDangSua.khoa,
      ten: chiSoDangSua.ten,
      moTa: chiSoDangSua.moTa ?? "",
      donViDo: chiSoDangSua.donViDo ?? "",
      nhom: chiSoDangSua.nhom,
    } : { boPhanId: boPhanIdMacDinh, khoa: "", ten: "", moTa: "", donViDo: "", nhom: "MUC_TIEU" });
  }, [boPhanIdMacDinh, chiSoDangSua, open, reset]);

  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong && coQuyenTaiBoPhan(isEdit ? QUYEN.CHI_SO_SUA : QUYEN.CHI_SO_TAO, boPhan.id)), [cayBoPhan, coQuyenTaiBoPhan, isEdit]);

  const goiYKhoa = (ten: string) => {
    if (isEdit || daSuaKhoaTay) return;
    const khoa = boDau(ten).split(/[^a-z0-9]+/).filter(Boolean).join("_");
    form.setValue("khoa", khoa, { shouldDirty: true, shouldValidate: true });
  };
  const capNhatTen = (event: ChangeEvent<HTMLInputElement>) => goiYKhoa(event.target.value);
  const capNhatKhoa = (event: ChangeEvent<HTMLInputElement>) => {
    setDaSuaKhoaTay(event.target.value !== "");
  };
  const dongDialog = (giaTri: boolean) => {
    if (!giaTri) setDaSuaKhoaTay(false);
    onOpenChange(giaTri);
  };

  const onSubmit = (values: ChiSoFormData) => {
    const body: TaoChiSoBody = { ...values, moTa: values.moTa || undefined, donViDo: values.donViDo || undefined };
    if (chiSoDangSua) {
      sua.mutate({ khoa: body.khoa, ten: body.ten, moTa: body.moTa, donViDo: body.donViDo, nhom: body.nhom }, { onSuccess: () => dongDialog(false) });
      return;
    }
    tao.mutate(body, { onSuccess: () => dongDialog(false) });
  };

  const dangLuu = tao.isPending || sua.isPending;
  return (
    <Dialog open={open} onOpenChange={dongDialog}>
      <DialogContent>
        <DialogHeader><DialogTitle>{isEdit ? "Sửa chỉ số" : "Thêm chỉ số"}</DialogTitle><DialogDescription>Nhập thông tin chỉ số KPI cho bộ phận.</DialogDescription></DialogHeader>
        {isLoading || dangTaiQuyen ? <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><div className="grid grid-cols-2 gap-4"><Skeleton className="h-10" /><Skeleton className="h-10" /></div></div> : isError ? <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => refetch()}>Tải lại</Button></div> : (
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
            <FieldGroup>
              <Field><FieldLabel htmlFor="chi-so-bo-phan">Bộ phận</FieldLabel><Controller control={form.control} name="boPhanId" render={({ field }) => <Select id="chi-so-bo-phan" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref} disabled={isEdit} className="h-10 rounded-lg border border-input bg-background px-3 text-sm text-foreground"><option value="">Chọn bộ phận</option>{dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}</Select>} /><FieldError errors={[form.formState.errors.boPhanId]} /></Field>
              <Field><FieldLabel htmlFor="chi-so-ten">Tên chỉ số</FieldLabel><Input id="chi-so-ten" {...form.register("ten", { onChange: capNhatTen })} /><FieldError errors={[form.formState.errors.ten]} /></Field>
              <Field><FieldLabel htmlFor="chi-so-khoa">Khóa</FieldLabel><Input id="chi-so-khoa" {...form.register("khoa", { onChange: capNhatKhoa })} /><p className="text-xs text-muted-foreground">Khóa được gợi ý từ tên chỉ số. Đổi khóa có thể ảnh hưởng công thức đang dùng tên biến này.</p><FieldError errors={[form.formState.errors.khoa]} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field><FieldLabel htmlFor="chi-so-nhom">Nhóm</FieldLabel><Controller control={form.control} name="nhom" render={({ field }) => <Select id="chi-so-nhom" name={field.name} value={field.value} onValueChange={field.onChange} onBlur={field.onBlur} ref={field.ref}><option value="MUC_TIEU">Mục tiêu</option><option value="KET_QUA">Kết quả</option></Select>} /><FieldError errors={[form.formState.errors.nhom]} /></Field>
                <Field><FieldLabel htmlFor="chi-so-don-vi">Đơn vị đo</FieldLabel><Input id="chi-so-don-vi" placeholder="%, lượt, giờ" {...form.register("donViDo")} /><FieldError errors={[form.formState.errors.donViDo]} /></Field>
              </div>
              <Field><FieldLabel htmlFor="chi-so-mo-ta">Mô tả</FieldLabel><textarea id="chi-so-mo-ta" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...form.register("moTa")} /><FieldError errors={[form.formState.errors.moTa]} /></Field>
            </FieldGroup>
            <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => dongDialog(false)} disabled={dangLuu}>Hủy</Button><Button type="submit" variant="create" disabled={dangLuu}>{dangLuu ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Thêm chỉ số"}</Button></div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
