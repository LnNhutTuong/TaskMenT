"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { lienKetKetQuaChinhSchema, type LienKetKetQuaChinhValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import { useChiTietMucTieu, useDsMucTieu } from "@/hooks/use-muc-tieu";
import { useLienKetKetQuaChinh } from "@/hooks/use-nhiem-vu";
import { dinhDangGiaTriTienDo } from "@/utils/muc-tieu/mau-tien-do";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

type NoiDungProps = {
  nhiemVuId: string;
  boPhanQuanLyId: string;
  dsIdDaLienKet: string[];
  onDong: () => void;
};

type Props = Omit<NoiDungProps, "onDong"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function ChonKetQuaChinh({ mucTieuId, dsIdDaLienKet, value, onValueChange }: {
  mucTieuId: string;
  dsIdDaLienKet: string[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  const { data, isLoading, isError, refetch } = useChiTietMucTieu(mucTieuId || null);

  if (isLoading) return <Skeleton className="h-10 w-full" />;

  if (isError) return <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải kết quả chính.</span><Button type="button" variant="outline" size="sm" onClick={() => refetch()}>Thử lại</Button></div>;

  if (data && !data.ketQuaChinh.length) return <p className="text-sm text-muted-foreground">Mục tiêu này chưa có kết quả chính.</p>;

  return (
    <Select id="lien-ket-ket-qua" value={value} onValueChange={onValueChange} disabled={!data}>
      <option value="">{mucTieuId ? "Chọn kết quả chính" : "Chọn mục tiêu trước"}</option>
      {data?.ketQuaChinh.map((ketQua) => {
        const daLienKet = dsIdDaLienKet.includes(ketQua.id);
        const giaTri = `${dinhDangGiaTriTienDo(ketQua.giaTriHienTai)} / ${dinhDangGiaTriTienDo(ketQua.giaTriMucTieu)}${ketQua.donViDo ? ` ${ketQua.donViDo}` : ""}`;
        return <option key={ketQua.id} value={ketQua.id} disabled={daLienKet}>{`${ketQua.tieuDe} (${giaTri})${daLienKet ? " - đã liên kết" : ""}`}</option>;
      })}
    </Select>
  );
}

function NoiDungLienKet({ nhiemVuId, boPhanQuanLyId, dsIdDaLienKet, onDong }: NoiDungProps) {
  const { data, isLoading, isError, refetch } = useDsMucTieu({ boPhanId: boPhanQuanLyId });
  const form = useForm<LienKetKetQuaChinhValues>({ resolver: zodResolver(lienKetKetQuaChinhSchema), defaultValues: { mucTieuId: "", ketQuaChinhId: "" } });
  const mucTieuId = useWatch({ control: form.control, name: "mucTieuId" });
  const lienKet = useLienKetKetQuaChinh(nhiemVuId);

  const xuLyLienKet = ({ ketQuaChinhId }: LienKetKetQuaChinhValues) => {
    lienKet.mutate({ ketQuaChinhId }, { onSuccess: onDong });
  };

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div>;

  if (isError) return <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách mục tiêu.</p><Button type="button" variant="outline" onClick={() => refetch()}>Thử lại</Button></div>;

  if (!data?.data.length) return <p className="py-4 text-center text-sm text-muted-foreground">Bộ phận này chưa có mục tiêu.</p>;

  return (
    <form onSubmit={form.handleSubmit(xuLyLienKet)} className="space-y-4">
      <FieldGroup className="gap-3">
        <Field>
          <FieldLabel htmlFor="lien-ket-muc-tieu">Mục tiêu</FieldLabel>
          <Controller control={form.control} name="mucTieuId" render={({ field }) => (
            <Select id="lien-ket-muc-tieu" value={field.value} onValueChange={(value) => { field.onChange(value); form.setValue("ketQuaChinhId", ""); }}>
              <option value="">Chọn mục tiêu</option>
              {data.data.map((mucTieu) => <option key={mucTieu.id} value={mucTieu.id}>{mucTieu.tieuDe}</option>)}
            </Select>
          )} />
          <FieldError errors={[form.formState.errors.mucTieuId]} />
        </Field>
        <Field>
          <FieldLabel htmlFor="lien-ket-ket-qua">Kết quả chính</FieldLabel>
          <Controller control={form.control} name="ketQuaChinhId" render={({ field }) => <ChonKetQuaChinh mucTieuId={mucTieuId} dsIdDaLienKet={dsIdDaLienKet} value={field.value} onValueChange={field.onChange} />} />
          <FieldError errors={[form.formState.errors.ketQuaChinhId]} />
        </Field>
      </FieldGroup>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDong} disabled={lienKet.isPending}>Hủy</Button>
        <Button type="submit" variant="create" disabled={lienKet.isPending}>{lienKet.isPending ? "Đang liên kết..." : "Liên kết"}</Button>
      </div>
    </form>
  );
}

export default function DialogLienKetKetQua({ open, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="mb-4">
          <DialogTitle>Liên kết kết quả chính</DialogTitle>
          <DialogDescription>Chọn mục tiêu của bộ phận, rồi chọn kết quả chính.</DialogDescription>
        </DialogHeader>
        <NoiDungLienKet {...props} onDong={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
