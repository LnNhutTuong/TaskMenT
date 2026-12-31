"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import { suaNhiemVuSchema, taoNhiemVuSchema, type SuaNhiemVuFormValues, type TaoNhiemVuFormValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import { MucUuTien, type SuaNhiemVuBody, type TaoNhiemVuBody } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDsCongThuc } from "@/hooks/use-cong-thuc";
import { useChiTietNhiemVu, useSuaNhiemVu, useTaoNhiemVu } from "@/hooks/use-nhiem-vu";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useMemo } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  nhiemVuId?: string | null;
  nhiemVuChaId?: string | null;
  boPhanMacDinhId?: string | null;
};

function layNgay(ngay?: string | null) {
  if (!ngay) return "";
  const date = new Date(ngay);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export default function DialogNhiemVu({ open, onOpenChange, nhiemVuId, nhiemVuChaId, boPhanMacDinhId }: Props) {
  const isEdit = !!nhiemVuId;
  const { data: chiTiet, isLoading: dangTaiChiTiet, isError: loiChiTiet, refetch } = useChiTietNhiemVu(open && nhiemVuId ? nhiemVuId : null);
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((bp) => !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_TAO, bp.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const formTao = useForm<TaoNhiemVuFormValues>({ resolver: zodResolver(taoNhiemVuSchema), defaultValues: { tieuDe: "", boPhanQuanLyId: boPhanMacDinhId ?? "", moTa: "", moTaKpi: "", mucUuTien: MucUuTien.TRUNG_BINH, hanHoanThanh: "", nhiemVuChaId: nhiemVuChaId ?? "", congThucId: "" } });
  const formSua = useForm<SuaNhiemVuFormValues>({ resolver: zodResolver(suaNhiemVuSchema), defaultValues: { tieuDe: "", moTa: "", moTaKpi: "", mucUuTien: MucUuTien.TRUNG_BINH, hanHoanThanh: "", congThucId: "" } });
  const boPhanTaoId = useWatch({ control: formTao.control, name: "boPhanQuanLyId" });
  const boPhanId = isEdit ? chiTiet?.boPhanQuanLyId ?? "" : boPhanTaoId;
  const { data: dsCongThuc, isLoading: dangTaiCongThuc, isError: loiCongThuc, refetch: taiLaiCongThuc } = useDsCongThuc({ boPhanId: boPhanId || undefined, capApDung: "NHIEM_VU" });
  const tao = useTaoNhiemVu();
  const sua = useSuaNhiemVu(nhiemVuId ?? "");

  useEffect(() => {
    if (!open) return;
    if (isEdit) {
      if (!chiTiet) return;
      formSua.reset({ tieuDe: chiTiet.tieuDe, moTa: chiTiet.moTa ?? "", moTaKpi: chiTiet.moTaKpi ?? "", mucUuTien: chiTiet.mucUuTien, hanHoanThanh: layNgay(chiTiet.hanHoanThanh), congThucId: chiTiet.congThucId ?? "" });
      return;
    }
    formTao.reset({ tieuDe: "", boPhanQuanLyId: boPhanMacDinhId ?? "", moTa: "", moTaKpi: "", mucUuTien: MucUuTien.TRUNG_BINH, hanHoanThanh: "", nhiemVuChaId: nhiemVuChaId ?? "", congThucId: "" });
  }, [chiTiet, formSua, formTao, isEdit, nhiemVuChaId, boPhanMacDinhId, open]);

  const xuLyTao = (giaTri: TaoNhiemVuFormValues) => {
    const body: TaoNhiemVuBody = { ...giaTri, moTa: giaTri.moTa || undefined, moTaKpi: giaTri.moTaKpi || undefined, hanHoanThanh: giaTri.hanHoanThanh || undefined, nhiemVuChaId: giaTri.nhiemVuChaId || undefined, congThucId: giaTri.congThucId || undefined };
    tao.mutate(body, { onSuccess: () => onOpenChange(false) });
  };
  const xuLySua = (giaTri: SuaNhiemVuFormValues) => {
    const body: SuaNhiemVuBody = { tieuDe: giaTri.tieuDe, moTa: giaTri.moTa || null, moTaKpi: giaTri.moTaKpi || null, mucUuTien: giaTri.mucUuTien, hanHoanThanh: giaTri.hanHoanThanh || null, congThucId: giaTri.congThucId || null };
    sua.mutate(body, { onSuccess: () => onOpenChange(false) });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="mb-4"><DialogTitle>{isEdit ? "Sửa nhiệm vụ" : nhiemVuChaId ? "Thêm nhiệm vụ con" : "Thêm nhiệm vụ"}</DialogTitle><DialogDescription>Nhập thông tin nhiệm vụ và bộ phận quản lý.</DialogDescription></DialogHeader>
        {isEdit && dangTaiChiTiet ? <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-24 w-full" /></div> : isEdit && loiChiTiet ? <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải chi tiết nhiệm vụ.</p><Button type="button" variant="outline" onClick={() => refetch()}>Thử lại</Button></div> : dangTaiBoPhan || dangTaiQuyen ? <div className="space-y-4"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-24 w-full" /></div> : loiBoPhan ? <div className="space-y-3 py-4 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => taiLaiBoPhan()}>Thử lại</Button></div> : isEdit ? (
          <form onSubmit={formSua.handleSubmit(xuLySua)} className="space-y-3"><FieldGroup className="gap-3">
            <Field><FieldLabel htmlFor="nhiem-vu-bo-phan-sua">Bộ phận</FieldLabel><Select id="nhiem-vu-bo-phan-sua" value={boPhanId} disabled><option value={boPhanId}>{chiTiet?.boPhanQuanLy?.ten ?? "Bộ phận hiện tại"}</option></Select></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-tieu-de">Tiêu đề</FieldLabel><Input id="nhiem-vu-tieu-de" {...formSua.register("tieuDe")} /><FieldError errors={[formSua.formState.errors.tieuDe]} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-mo-ta">Mô tả</FieldLabel><textarea id="nhiem-vu-mo-ta" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...formSua.register("moTa")} /><FieldError errors={[formSua.formState.errors.moTa]} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-kpi">Mô tả KPI</FieldLabel><textarea id="nhiem-vu-kpi" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...formSua.register("moTaKpi")} /><FieldError errors={[formSua.formState.errors.moTaKpi]} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-uu-tien">Mức ưu tiên</FieldLabel><Controller control={formSua.control} name="mucUuTien" render={({ field }) => <Select id="nhiem-vu-uu-tien" value={field.value} onValueChange={field.onChange}><option value={MucUuTien.THAP}>Thấp</option><option value={MucUuTien.TRUNG_BINH}>Trung bình</option><option value={MucUuTien.CAO}>Cao</option><option value={MucUuTien.KHAN_CAP}>Khẩn cấp</option></Select>} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-han">Hạn hoàn thành</FieldLabel><Input id="nhiem-vu-han" type="date" {...formSua.register("hanHoanThanh")} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-cong-thuc">Công thức KPI</FieldLabel><Controller control={formSua.control} name="congThucId" render={({ field }) => <Select id="nhiem-vu-cong-thuc" value={field.value ?? ""} onValueChange={field.onChange} disabled={!boPhanId || dangTaiCongThuc}><option value="">Không chọn công thức</option>{dsCongThuc?.data.map((item) => <option key={item.id} value={item.id}>{item.ten}</option>)}</Select>} />{loiCongThuc && <Button type="button" size="sm" variant="outline" onClick={() => taiLaiCongThuc()}>Tải lại công thức</Button>}</Field>
          </FieldGroup><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={sua.isPending}>Hủy</Button><Button type="submit" variant="create" disabled={sua.isPending}>{sua.isPending ? "Đang lưu..." : "Lưu thay đổi"}</Button></div></form>
        ) : (
          <form onSubmit={formTao.handleSubmit(xuLyTao)} className="space-y-3"><FieldGroup className="gap-3">
            <Field><FieldLabel htmlFor="nhiem-vu-bo-phan">Bộ phận</FieldLabel><Controller control={formTao.control} name="boPhanQuanLyId" render={({ field }) => <Select id="nhiem-vu-bo-phan" value={field.value} onValueChange={(value) => { field.onChange(value); formTao.setValue("congThucId", ""); }} disabled={!!nhiemVuChaId || !!boPhanMacDinhId}><option value="">Chọn bộ phận</option>{dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}</Select>} /><FieldError errors={[formTao.formState.errors.boPhanQuanLyId]} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-tieu-de-tao">Tiêu đề</FieldLabel><Input id="nhiem-vu-tieu-de-tao" {...formTao.register("tieuDe")} /><FieldError errors={[formTao.formState.errors.tieuDe]} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-mo-ta-tao">Mô tả</FieldLabel><textarea id="nhiem-vu-mo-ta-tao" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...formTao.register("moTa")} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-kpi-tao">Mô tả KPI</FieldLabel><textarea id="nhiem-vu-kpi-tao" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...formTao.register("moTaKpi")} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-uu-tien-tao">Mức ưu tiên</FieldLabel><Controller control={formTao.control} name="mucUuTien" render={({ field }) => <Select id="nhiem-vu-uu-tien-tao" value={field.value} onValueChange={field.onChange}><option value={MucUuTien.THAP}>Thấp</option><option value={MucUuTien.TRUNG_BINH}>Trung bình</option><option value={MucUuTien.CAO}>Cao</option><option value={MucUuTien.KHAN_CAP}>Khẩn cấp</option></Select>} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-han-tao">Hạn hoàn thành</FieldLabel><Input id="nhiem-vu-han-tao" type="date" {...formTao.register("hanHoanThanh")} /></Field>
            <Field><FieldLabel htmlFor="nhiem-vu-cong-thuc-tao">Công thức KPI</FieldLabel><Controller control={formTao.control} name="congThucId" render={({ field }) => <Select id="nhiem-vu-cong-thuc-tao" value={field.value ?? ""} onValueChange={field.onChange} disabled={!boPhanId || dangTaiCongThuc}><option value="">Không chọn công thức</option>{dsCongThuc?.data.map((item) => <option key={item.id} value={item.id}>{item.ten}</option>)}</Select>} />{loiCongThuc && <Button type="button" size="sm" variant="outline" onClick={() => taiLaiCongThuc()}>Tải lại công thức</Button>}</Field>
          </FieldGroup><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={tao.isPending}>Hủy</Button><Button type="submit" variant="create" disabled={tao.isPending}>{tao.isPending ? "Đang lưu..." : "Thêm nhiệm vụ"}</Button></div></form>
        )}
      </DialogContent>
    </Dialog>
  );
}
