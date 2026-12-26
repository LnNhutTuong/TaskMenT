"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import type { boPhanTreeType } from "@/features/bo-phan/type/boPhan.type";
import { giaoNhiemVuSchema, type GiaoNhiemVuFormValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import { useCayBoPhan, useDsThanhVien } from "@/hooks/use-bo-phan";
import { useGiaoNhiemVu } from "@/hooks/use-nhiem-vu";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nhiemVuId: string;
  boPhanQuanLyId: string;
  dsNguoiDaGiaoId: string[];
};

// Cùng hướng giao với backend: nội bộ hoặc bộ phận con cháu còn hoạt động.
function layBoPhanDuocGiao(cay: boPhanTreeType[], boPhanQuanLyId: string) {
  const goc = lamPhang(cay).find((bp) => bp.id === boPhanQuanLyId);
  return goc ? lamPhang([goc]).filter((bp) => !bp.ngungHoatDong) : [];
}

function ChonNguoiThucHien({ boPhanId, dsNguoiDaGiaoId, value, onValueChange }: {
  boPhanId: string;
  dsNguoiDaGiaoId: string[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  const { data: dsThanhVien, isLoading, isError, refetch } = useDsThanhVien(boPhanId || null, false);

  if (isLoading) return <Skeleton className="h-10 w-full" />;

  if (isError) return <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách thành viên.</span><Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Thử lại</Button></div>;

  if (boPhanId && !dsThanhVien?.length) return <p className="text-sm text-muted-foreground">Bộ phận này chưa có thành viên.</p>;

  return (
    <Select id="giao-nhiem-vu-nguoi" value={value} onValueChange={onValueChange} disabled={!boPhanId}>
      <option value="">Chọn người thực hiện</option>
      {dsThanhVien?.map(({ nguoiDung }) => {
        const daGiao = dsNguoiDaGiaoId.includes(nguoiDung.id);
        return <option key={nguoiDung.id} value={nguoiDung.id} disabled={daGiao}>{`${nguoiDung.ten} (${nguoiDung.email})${daGiao ? " - đã được giao" : ""}`}</option>;
      })}
    </Select>
  );
}

export default function DialogGiaoNhiemVu({ open, onOpenChange, nhiemVuId, boPhanQuanLyId, dsNguoiDaGiaoId }: Props) {
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => layBoPhanDuocGiao(cayBoPhan ?? [], boPhanQuanLyId), [cayBoPhan, boPhanQuanLyId]);
  const form = useForm<GiaoNhiemVuFormValues>({ resolver: zodResolver(giaoNhiemVuSchema), defaultValues: { boPhanId: "", nguoiDungId: "" } });
  const boPhanId = useWatch({ control: form.control, name: "boPhanId" });
  const giao = useGiaoNhiemVu(nhiemVuId);

  useEffect(() => {
    if (open) form.reset({ boPhanId: "", nguoiDungId: "" });
  }, [form, open]);

  const xuLyGiao = (giaTri: GiaoNhiemVuFormValues) => {
    giao.mutate(giaTri, { onSuccess: () => onOpenChange(false) });
  };

  const noiDung = () => {
    if (dangTaiBoPhan) return <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>;

    if (loiBoPhan) return <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => taiLaiBoPhan()}>Thử lại</Button></div>;

    if (!dsBoPhan.length) return <p className="py-4 text-center text-sm text-muted-foreground">Không có bộ phận nào có thể giao.</p>;

    return (
      <form onSubmit={form.handleSubmit(xuLyGiao)} className="space-y-3">
        <FieldGroup className="gap-3">
          <Field>
            <FieldLabel htmlFor="giao-nhiem-vu-bo-phan">Bộ phận</FieldLabel>
            <Controller control={form.control} name="boPhanId" render={({ field }) => (
              <Select id="giao-nhiem-vu-bo-phan" value={field.value} onValueChange={(value) => { field.onChange(value); form.setValue("nguoiDungId", ""); }}>
                <option value="">Chọn bộ phận</option>
                {dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}
              </Select>
            )} />
            <FieldError errors={[form.formState.errors.boPhanId]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="giao-nhiem-vu-nguoi">Người thực hiện</FieldLabel>
            <Controller control={form.control} name="nguoiDungId" render={({ field }) => <ChonNguoiThucHien boPhanId={boPhanId} dsNguoiDaGiaoId={dsNguoiDaGiaoId} value={field.value} onValueChange={field.onChange} />} />
            <FieldError errors={[form.formState.errors.nguoiDungId]} />
          </Field>
        </FieldGroup>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={giao.isPending}>Hủy</Button>
          <Button type="submit" variant="create" disabled={giao.isPending}>{giao.isPending ? "Đang giao..." : "Giao việc"}</Button>
        </div>
      </form>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="mb-4">
          <DialogTitle>Giao nhiệm vụ</DialogTitle>
          <DialogDescription>Chọn bộ phận và người thực hiện.</DialogDescription>
        </DialogHeader>
        {noiDung()}
      </DialogContent>
    </Dialog>
  );
}
