"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { ChiSoNhapType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { nhapChiSoSchema, type NhapChiSoFormValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

type Props = {
  open: boolean;
  tieuDe: string;
  moTa: string;
  dsChiSo: ChiSoNhapType[];
  giaTriDaNhap: Map<string, number>; // theo khóa chỉ số
  dangLuu: boolean;
  onDong: () => void;
  onLuu: (body: NhapChiSoFormValues) => void;
};

// Chỉ được dựng khi hộp đang mở, nên mỗi lần mở lại lấy giá trị mới nhất
function FormNhapChiSo({ dsChiSo, giaTriDaNhap, dangLuu, onDong, onLuu }: Omit<Props, "open" | "tieuDe" | "moTa">) {
  const { register, handleSubmit, formState: { errors } } = useForm<NhapChiSoFormValues>({
    resolver: zodResolver(nhapChiSoSchema),
    defaultValues: { danhSach: dsChiSo.map((chiSo) => ({ chiSoId: chiSo.id, giaTri: giaTriDaNhap.get(chiSo.khoa) })) },
  });

  return (
    <form onSubmit={handleSubmit(onLuu)} className="space-y-4" noValidate>
      <FieldGroup className="gap-3">
        {dsChiSo.map((chiSo, index) => (
          <Field key={chiSo.id}>
            <FieldLabel htmlFor={`chi-so-${chiSo.id}`}>{chiSo.ten}{chiSo.donViDo ? ` (${chiSo.donViDo})` : ""}</FieldLabel>
            <Input id={`chi-so-${chiSo.id}`} type="number" inputMode="decimal" min={0} step="any" className="h-11 text-base" aria-invalid={!!errors.danhSach?.[index]?.giaTri} {...register(`danhSach.${index}.giaTri`, { valueAsNumber: true })} />
            <FieldError errors={[errors.danhSach?.[index]?.giaTri]} />
          </Field>
        ))}
      </FieldGroup>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onDong} disabled={dangLuu}>Hủy</Button>
        <Button type="submit" size="lg" disabled={dangLuu}>{dangLuu ? "Đang lưu..." : "Lưu"}</Button>
      </div>
    </form>
  );
}

export default function DialogNhapChiSo({ open, tieuDe, moTa, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={(mo) => { if (!mo && !props.dangLuu) props.onDong(); }}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="mb-4">
          <DialogTitle>{tieuDe}</DialogTitle>
          <DialogDescription>{moTa}</DialogDescription>
        </DialogHeader>
        {open && <FormNhapChiSo {...props} />}
      </DialogContent>
    </Dialog>
  );
}
