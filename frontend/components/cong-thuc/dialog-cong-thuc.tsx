"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import { congThucSchema, chuyenDoiCongThucPayload, type CongThucFormData } from "@/features/cong-thuc/schema/cong-thuc.schema";
import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";
import type { CongThucType, TaoCongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useSuaCongThuc, useTaoCongThuc } from "@/hooks/use-cong-thuc";
import { useGetDs as useDsChiSo } from "@/hooks/user-chi-so";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { hienThiBieuThuc, luuBieuThuc, taoChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; congThucDangSua?: CongThucType | null; boPhanIdMacDinh?: string };
type KieuTaoCongThuc = "TY_LE_MUC_TIEU" | "DAT_KHONG_DAT" | "TU_GHEP";

function nhanDienMauCongThuc(congThuc: CongThucType, dsChiSo: ReturnType<typeof taoChiSoBieuThuc>) {
  const diem = Number(congThuc.bieuThucToiDa);
  if (!Number.isFinite(diem) || diem <= 0) return null;
  const bieuThucTyLe = (ketQua: string, mucTieu: string) => `${mucTieu} > 0 ? ${diem} * min(max(${ketQua} / ${mucTieu}, 0), 1) : 0`;
  const bieuThucDatKhongDat = (ketQua: string) => `${diem} * min(max(${ketQua}, 0), 1)`;

  for (const ketQua of dsChiSo.filter((chiSo) => chiSo.nhom === "KET_QUA")) {
    if (congThuc.bieuThuc === bieuThucDatKhongDat(ketQua.khoa)) {
      return { kieu: "DAT_KHONG_DAT" as const, ketQuaChiSoId: ketQua.id, mucTieuChiSoId: "", diemToiDa: String(diem) };
    }
    for (const mucTieu of dsChiSo.filter((chiSo) => chiSo.nhom === "MUC_TIEU")) {
      if (congThuc.bieuThuc === bieuThucTyLe(ketQua.khoa, mucTieu.khoa)) {
        return { kieu: "TY_LE_MUC_TIEU" as const, ketQuaChiSoId: ketQua.id, mucTieuChiSoId: mucTieu.id, diemToiDa: String(diem) };
      }
    }
  }
  return null;
}

export default function DialogCongThuc({ open, onOpenChange, congThucDangSua, boPhanIdMacDinh = "" }: Props) {
  const isEdit = !!congThucDangSua;
  const idMoForm = open ? (isEdit ? congThucDangSua?.id ?? "sua" : "tao") : "dong";
  const { data: cayBoPhan, isLoading, isError, refetch } = useCayBoPhan(false);
  const { coQuyenTaiBoPhan, isLoading: dangTaiQuyen } = usePermission();
  const tao = useTaoCongThuc();
  const sua = useSuaCongThuc(congThucDangSua?.id ?? "");
  const form = useForm<CongThucFormData>({ resolver: zodResolver(congThucSchema), defaultValues: { boPhanId: "", ten: "", bieuThuc: "", bieuThucToiDa: "", moTa: "", capApDung: "NHIEM_VU" } });
  const { reset, setValue } = form;
  const boPhanIdDangChon = form.watch("boPhanId");
  const capApDungDangChon = form.watch("capApDung");
  const boPhanIdTaiChiSo = congThucDangSua?.boPhanId ?? boPhanIdDangChon;
  const { data: ketQuaChiSo, isFetching: dangTaiChiSo, isError: loiTaiChiSo, refetch: taiLaiChiSo } = useDsChiSo({ boPhanId: boPhanIdTaiChiSo || undefined });
  const dsChiSo = useMemo(() => taoChiSoBieuThuc(((ketQuaChiSo?.data as ChiSoType[] | undefined) ?? []).filter((chiSo) => chiSo.boPhanId === boPhanIdTaiChiSo)), [boPhanIdTaiChiSo, ketQuaChiSo?.data]);
  const dsChiSoMucTieu = dsChiSo.filter((chiSo) => chiSo.nhom === "MUC_TIEU");
  const dsChiSoKetQua = dsChiSo.filter((chiSo) => chiSo.nhom === "KET_QUA");
  const [kieuTao, setKieuTao] = useState<KieuTaoCongThuc>("TY_LE_MUC_TIEU");
  const [idCheDoDaKhoiTao, setIdCheDoDaKhoiTao] = useState("dong");
  const [mucTieuChiSoId, setMucTieuChiSoId] = useState("");
  const [ketQuaChiSoId, setKetQuaChiSoId] = useState("");
  const [diemToiDa, setDiemToiDa] = useState("10");
  const chiSoMucTieu = dsChiSoMucTieu.find((chiSo) => chiSo.id === mucTieuChiSoId);
  const chiSoKetQua = dsChiSoKetQua.find((chiSo) => chiSo.id === ketQuaChiSoId);
  const bieuThucRef = useRef<HTMLTextAreaElement | null>(null);
  const bieuThucToiDaRef = useRef<HTMLInputElement | null>(null);
  const bieuThucField = form.register("bieuThuc");
  const bieuThucToiDaField = form.register("bieuThucToiDa");
  useEffect(() => {
    if (!open || isEdit) return;
    reset({ boPhanId: boPhanIdMacDinh, ten: "", bieuThuc: "", bieuThucToiDa: "", moTa: "", capApDung: "NHIEM_VU" });
  }, [boPhanIdMacDinh, isEdit, open, reset]);
  useEffect(() => {
    if (!open || !isEdit || !congThucDangSua) return;
    if (congThucDangSua.capApDung === "NHIEM_VU" && dangTaiChiSo) return;
    reset({ boPhanId: congThucDangSua.boPhanId, ten: congThucDangSua.ten, bieuThuc: congThucDangSua.capApDung === "NHIEM_VU" ? hienThiBieuThuc(congThucDangSua.bieuThuc, dsChiSo) : congThucDangSua.bieuThuc, bieuThucToiDa: congThucDangSua.bieuThucToiDa ? (congThucDangSua.capApDung === "NHIEM_VU" ? hienThiBieuThuc(congThucDangSua.bieuThucToiDa, dsChiSo) : congThucDangSua.bieuThucToiDa) : "", moTa: congThucDangSua.moTa ?? "", capApDung: congThucDangSua.capApDung });
  }, [congThucDangSua, dangTaiChiSo, dsChiSo, isEdit, open, reset]);
  useEffect(() => {
    if (!open) {
      setIdCheDoDaKhoiTao("dong");
      return;
    }
    if (isEdit && congThucDangSua?.capApDung === "NHIEM_VU" && dangTaiChiSo) return;
    const mau = isEdit && congThucDangSua?.capApDung === "NHIEM_VU"
      ? nhanDienMauCongThuc(congThucDangSua, dsChiSo)
      : null;
    setKieuTao(mau?.kieu ?? (isEdit ? "TU_GHEP" : "TY_LE_MUC_TIEU"));
    setMucTieuChiSoId(mau?.mucTieuChiSoId ?? "");
    setKetQuaChiSoId(mau?.ketQuaChiSoId ?? "");
    setDiemToiDa(mau?.diemToiDa ?? "10");
    setIdCheDoDaKhoiTao(idMoForm);
  }, [congThucDangSua, dangTaiChiSo, dsChiSo, idMoForm, isEdit, open]);
  useEffect(() => {
    if (!open || dangTaiChiSo) return;
    if (!dsChiSoMucTieu.some((chiSo) => chiSo.id === mucTieuChiSoId)) {
      setMucTieuChiSoId(dsChiSoMucTieu[0]?.id ?? "");
    }
    if (!dsChiSoKetQua.some((chiSo) => chiSo.id === ketQuaChiSoId)) {
      setKetQuaChiSoId(dsChiSoKetQua[0]?.id ?? "");
    }
  }, [dangTaiChiSo, dsChiSoKetQua, dsChiSoMucTieu, ketQuaChiSoId, mucTieuChiSoId, open]);
  useEffect(() => {
    if (idCheDoDaKhoiTao !== idMoForm || capApDungDangChon !== "NHIEM_VU" || kieuTao === "TU_GHEP") return;
    const diem = Number(diemToiDa);
    if (!chiSoKetQua || !Number.isFinite(diem) || diem <= 0 || (kieuTao === "TY_LE_MUC_TIEU" && !chiSoMucTieu)) {
      setValue("bieuThuc", "");
      return;
    }
    const bieuThuc = kieuTao === "TY_LE_MUC_TIEU"
      ? `${chiSoMucTieu?.khoa} > 0 ? ${diem} * min(max(${chiSoKetQua.khoa} / ${chiSoMucTieu?.khoa}, 0), 1) : 0`
      : `${diem} * min(max(${chiSoKetQua.khoa}, 0), 1)`;
    setValue("bieuThuc", bieuThuc);
    setValue("bieuThucToiDa", String(diem));
  }, [capApDungDangChon, chiSoKetQua, chiSoMucTieu, diemToiDa, idCheDoDaKhoiTao, idMoForm, kieuTao, setValue]);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong && coQuyenTaiBoPhan(isEdit ? QUYEN.CONG_THUC_SUA : QUYEN.CONG_THUC_TAO, boPhan.id)), [cayBoPhan, coQuyenTaiBoPhan, isEdit]);

  const dongDialog = (value: boolean) => onOpenChange(value);
  const doiKieuTao = (kieuMoi: KieuTaoCongThuc) => {
    if (kieuMoi === "TU_GHEP" && kieuTao !== "TU_GHEP") {
      setValue("bieuThuc", hienThiBieuThuc(form.getValues("bieuThuc"), dsChiSo));
      setValue("bieuThucToiDa", hienThiBieuThuc(form.getValues("bieuThucToiDa") ?? "", dsChiSo));
    }
    setKieuTao(kieuMoi);
  };
  const chenChiSo = useCallback((nhan: string, toiDa = false) => {
    const ref = toiDa ? bieuThucToiDaRef.current : bieuThucRef.current;
    const truong = toiDa ? "bieuThucToiDa" : "bieuThuc";
    const hienTai = form.getValues(truong) ?? "";
    const batDau = ref?.selectionStart ?? hienTai.length;
    const ketThuc = ref?.selectionEnd ?? hienTai.length;
    const token = `[[${nhan}]]`;
    const moi = `${hienTai.slice(0, batDau)}${token}${hienTai.slice(ketThuc)}`;
    form.setValue(truong, moi, { shouldDirty: true, shouldValidate: true });
    requestAnimationFrame(() => {
      ref?.focus();
      ref?.setSelectionRange(batDau + token.length, batDau + token.length);
    });
  }, [form]);
  const onSubmit = (values: CongThucFormData) => {
    let bieuThuc = values.bieuThuc;
    let bieuThucToiDa = values.bieuThucToiDa ?? "";
    if (values.capApDung === "NHIEM_VU" && kieuTao !== "TU_GHEP") {
      const diem = Number(diemToiDa);
      if (!chiSoKetQua || !Number.isFinite(diem) || diem <= 0) return;
      if (kieuTao === "TY_LE_MUC_TIEU" && !chiSoMucTieu) return;
      bieuThucToiDa = String(diem);
      bieuThuc = kieuTao === "TY_LE_MUC_TIEU"
        ? `${chiSoMucTieu?.khoa} > 0 ? ${diem} * min(max(${chiSoKetQua.khoa} / ${chiSoMucTieu?.khoa}, 0), 1) : 0`
        : `${diem} * min(max(${chiSoKetQua.khoa}, 0), 1)`;
    }
    const payload = chuyenDoiCongThucPayload({
      ...values,
      bieuThuc: values.capApDung === "NHIEM_VU" && kieuTao === "TU_GHEP" ? luuBieuThuc(bieuThuc, dsChiSo) : bieuThuc,
      bieuThucToiDa: values.capApDung === "NHIEM_VU" && kieuTao === "TU_GHEP" ? luuBieuThuc(bieuThucToiDa, dsChiSo) : bieuThucToiDa,
    });
    if (congThucDangSua) {
      sua.mutate({ ten: payload.ten, bieuThuc: payload.bieuThuc, bieuThucToiDa: payload.bieuThucToiDa, moTa: payload.moTa || undefined, capApDung: payload.capApDung }, { onSuccess: () => dongDialog(false) });
      return;
    }
    const body: TaoCongThucType = { ...payload, moTa: payload.moTa || undefined };
    tao.mutate(body, { onSuccess: () => dongDialog(false) });
  };
  const dangLuu = tao.isPending || sua.isPending;
  const thieuChiSoBatBuoc = capApDungDangChon === "NHIEM_VU" && kieuTao !== "TU_GHEP" && (
    dangTaiChiSo ||
    !chiSoKetQua ||
    (kieuTao === "TY_LE_MUC_TIEU" && !chiSoMucTieu) ||
    !Number.isFinite(Number(diemToiDa)) ||
    Number(diemToiDa) <= 0
  );

  const khongDuChiSo = Boolean(boPhanIdDangChon && (
    (kieuTao === "TY_LE_MUC_TIEU" && !dsChiSoMucTieu.length) ||
    (kieuTao === "DAT_KHONG_DAT" && !dsChiSoKetQua.length)
  ));

  return <Dialog open={open} onOpenChange={dongDialog}><DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto p-5 sm:p-6">
    <DialogHeader className="mb-5 border-b border-border pb-4"><DialogTitle>{isEdit ? "Sửa công thức KPI" : "Tạo công thức KPI"}</DialogTitle><DialogDescription>Chọn cách tính, chỉ số và điểm. Hệ thống tự tạo công thức.</DialogDescription></DialogHeader>
    {isLoading || dangTaiQuyen || (isEdit && congThucDangSua?.capApDung === "NHIEM_VU" && dangTaiChiSo) ? <div className="space-y-4 py-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-20 w-full" /><Skeleton className="h-10 w-full" /></div> : isError ? <div className="space-y-3 py-6 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button type="button" variant="outline" onClick={() => refetch()}>Tải lại</Button></div> : loiTaiChiSo && boPhanIdTaiChiSo && (capApDungDangChon === "NHIEM_VU" || congThucDangSua?.capApDung === "NHIEM_VU") ? <div className="space-y-3 py-6 text-center text-sm text-muted-foreground"><p>Không thể tải chỉ số của bộ phận.</p><Button type="button" variant="outline" onClick={() => taiLaiChiSo()}>Tải lại</Button></div> : (
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <FieldGroup className="gap-4">
          <section className="space-y-3">
            <h3 className="text-sm font-semibold">Thông tin</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field><FieldLabel htmlFor="cong-thuc-bo-phan">Bộ phận</FieldLabel><Controller control={form.control} name="boPhanId" render={({ field }) => <Select id="cong-thuc-bo-phan" name={field.name} value={field.value} onChange={(event) => { if (event.target.value !== field.value) { form.setValue("bieuThuc", ""); form.setValue("bieuThucToiDa", ""); } field.onChange(event.target.value); }} onBlur={field.onBlur} ref={field.ref} disabled={isEdit}><option value="">Chọn bộ phận</option>{dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}</Select>} /><FieldError errors={[form.formState.errors.boPhanId]} /></Field>
              <Field><FieldLabel htmlFor="cong-thuc-ten">Tên công thức</FieldLabel><Input id="cong-thuc-ten" {...form.register("ten")} /><FieldError errors={[form.formState.errors.ten]} /></Field>
            </div>
            <Field><FieldLabel htmlFor="cong-thuc-cap">Áp dụng cho</FieldLabel><Controller control={form.control} name="capApDung" render={({ field }) => <Select id="cong-thuc-cap" name={field.name} value={field.value} onChange={(event) => { if (event.target.value !== field.value) { form.setValue("bieuThuc", ""); form.setValue("bieuThucToiDa", ""); } field.onChange(event.target.value); }} onBlur={field.onBlur} ref={field.ref}><option value="NHIEM_VU">Từng nhiệm vụ</option><option value="KY">Tổng hợp cả kỳ</option></Select>} /><FieldError errors={[form.formState.errors.capApDung]} /></Field>
          </section>

          {capApDungDangChon === "NHIEM_VU" && <section className="space-y-4 border-t border-border pt-4">
            <div><h3 className="text-sm font-semibold">Cách tính điểm</h3><p className="mt-1 text-sm text-muted-foreground">Chọn mẫu phù hợp. Bạn không cần tự viết công thức.</p></div>
            <Field><FieldLabel htmlFor="cong-thuc-cach-tinh">Mẫu tính</FieldLabel><Select id="cong-thuc-cach-tinh" value={kieuTao} onChange={(event) => doiKieuTao(event.target.value as KieuTaoCongThuc)}><option value="TY_LE_MUC_TIEU">So sánh kết quả với mục tiêu</option><option value="DAT_KHONG_DAT">Đạt hoặc chưa đạt</option><option value="TU_GHEP">Tự ghép cách tính (nâng cao)</option></Select></Field>
            {kieuTao !== "TU_GHEP" ? <>
              {dangTaiChiSo && boPhanIdDangChon ? <div className="grid gap-3 sm:grid-cols-2"><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></div> : !boPhanIdDangChon ? <div className="rounded-md border border-border bg-muted/30 p-4 text-sm text-muted-foreground">Chọn bộ phận để xem các chỉ số có thể dùng.</div> : khongDuChiSo ? <div className="rounded-md border border-border bg-muted/30 p-4 text-sm text-muted-foreground">{kieuTao === "TY_LE_MUC_TIEU" ? "Mẫu này cần ít nhất một chỉ số Mục tiêu và một chỉ số Kết quả trong bộ phận." : "Mẫu này cần ít nhất một chỉ số Kết quả trong bộ phận."} Tạo chỉ số trước rồi quay lại đây.</div> : <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field><FieldLabel htmlFor="cong-thuc-chi-so-ket-qua">Kết quả thực tế</FieldLabel><Select id="cong-thuc-chi-so-ket-qua" value={ketQuaChiSoId} onChange={(event) => setKetQuaChiSoId(event.target.value)}><option value="">Chọn chỉ số kết quả</option>{dsChiSoKetQua.map((chiSo) => <option key={chiSo.id} value={chiSo.id}>{chiSo.ten}{chiSo.donViDo ? ` · ${chiSo.donViDo}` : ""}</option>)}</Select><p className="text-xs text-muted-foreground">Giá trị đã làm được, ví dụ số việc hoàn thành.</p></Field>
                  {kieuTao === "TY_LE_MUC_TIEU" && <Field><FieldLabel htmlFor="cong-thuc-chi-so-muc-tieu">Mục tiêu cần đạt</FieldLabel><Select id="cong-thuc-chi-so-muc-tieu" value={mucTieuChiSoId} onChange={(event) => setMucTieuChiSoId(event.target.value)}><option value="">Chọn chỉ số mục tiêu</option>{dsChiSoMucTieu.map((chiSo) => <option key={chiSo.id} value={chiSo.id}>{chiSo.ten}{chiSo.donViDo ? ` · ${chiSo.donViDo}` : ""}</option>)}</Select><p className="text-xs text-muted-foreground">Mức cần đạt để nhận đủ điểm.</p></Field>}
                </div>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,12rem)_1fr] sm:items-end">
                  <Field><FieldLabel htmlFor="cong-thuc-diem-toi-da">Điểm tối đa</FieldLabel><Input id="cong-thuc-diem-toi-da" type="number" min="0.01" step="any" value={diemToiDa} onChange={(event) => setDiemToiDa(event.target.value)} /><p className="text-xs text-muted-foreground">Ví dụ: 10 điểm.</p></Field>
                  <div className="rounded-md border border-border bg-muted/30 p-3 text-sm"><p className="font-medium">Kết quả sẽ tính như sau</p>{kieuTao === "TY_LE_MUC_TIEU" ? <p className="mt-1 text-muted-foreground">Đạt đủ {chiSoMucTieu?.ten ?? "mục tiêu"} được {diemToiDa || "…"} điểm. Đạt một nửa được một nửa số điểm; không vượt quá mức tối đa.</p> : <p className="mt-1 text-muted-foreground">Nhập 1 vào {chiSoKetQua?.ten ?? "kết quả"} nếu đạt để nhận {diemToiDa || "…"} điểm; nhập 0 nếu chưa đạt.</p>}</div>
                </div>
              </>}
            </> : <div className="space-y-4">
              <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc">Biểu thức</FieldLabel><textarea id="cong-thuc-bieu-thuc" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground" {...bieuThucField} ref={(element) => { bieuThucField.ref(element); bieuThucRef.current = element; }} /><p className="text-xs text-muted-foreground">Dùng phép tính và các chỉ số đã chọn bên dưới.</p><div className="flex flex-wrap gap-2">{dsChiSo.map((chiSo) => <Button key={chiSo.id} type="button" size="sm" variant="outline" onClick={() => chenChiSo(chiSo.nhanBieuThuc)}>{chiSo.ten} · {chiSo.nhom === "MUC_TIEU" ? "Mục tiêu" : "Kết quả"}{chiSo.donViDo ? ` · ${chiSo.donViDo}` : ""}</Button>)}</div><FieldError errors={[form.formState.errors.bieuThuc]} /></Field>
              <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc-toi-da">Biểu thức điểm tối đa (không bắt buộc)</FieldLabel><Input id="cong-thuc-bieu-thuc-toi-da" {...bieuThucToiDaField} ref={(element) => { bieuThucToiDaField.ref(element); bieuThucToiDaRef.current = element; }} /><FieldError errors={[form.formState.errors.bieuThucToiDa]} /></Field>
            </div>}
          </section>}

          {capApDungDangChon === "KY" && <section className="space-y-4 border-t border-border pt-4">
            <div><h3 className="text-sm font-semibold">Công thức tổng hợp kỳ</h3><p className="mt-1 text-sm text-muted-foreground">Nhập cách kết hợp điểm KPI của các nhiệm vụ trong kỳ.</p></div>
            <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc-ky">Biểu thức</FieldLabel><textarea id="cong-thuc-bieu-thuc-ky" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm text-foreground" {...bieuThucField} ref={(element) => { bieuThucField.ref(element); bieuThucRef.current = element; }} /><p className="text-xs text-muted-foreground">Hàm hỗ trợ: min, max, abs, round, floor, ceil, sqrt, pow.</p><FieldError errors={[form.formState.errors.bieuThuc]} /></Field>
            <Field><FieldLabel htmlFor="cong-thuc-bieu-thuc-toi-da-ky">Biểu thức điểm tối đa (không bắt buộc)</FieldLabel><Input id="cong-thuc-bieu-thuc-toi-da-ky" {...bieuThucToiDaField} ref={(element) => { bieuThucToiDaField.ref(element); bieuThucToiDaRef.current = element; }} /><FieldError errors={[form.formState.errors.bieuThucToiDa]} /></Field>
          </section>}

          <section className="space-y-3 border-t border-border pt-4">
            <h3 className="text-sm font-semibold">Mô tả thêm <span className="font-normal text-muted-foreground">(không bắt buộc)</span></h3>
            <textarea id="cong-thuc-mo-ta" aria-label="Mô tả công thức" rows={2} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground" {...form.register("moTa")} /><FieldError errors={[form.formState.errors.moTa]} />
            {isEdit && <p className="text-xs text-muted-foreground">Lưu thay đổi biểu thức sẽ tạo phiên bản công thức mới.</p>}
          </section>
        </FieldGroup>
        <div className="flex justify-end gap-2 border-t border-border pt-4"><Button type="button" variant="outline" onClick={() => dongDialog(false)} disabled={dangLuu}>Hủy</Button><Button type="submit" variant="create" disabled={dangLuu || (loiTaiChiSo && capApDungDangChon === "NHIEM_VU") || thieuChiSoBatBuoc}>{dangLuu ? "Đang lưu..." : isEdit ? "Lưu thay đổi" : "Tạo công thức"}</Button></div>
      </form>
    )}
  </DialogContent></Dialog>;
}
