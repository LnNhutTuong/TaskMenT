"use client";

import { DongThongBao, DongTrong, SO_DONG_BANG } from "@/components/ui/bang-co-dinh";
import { HopThaoTac } from "@/components/ui/hop-thao-tac";
import { PhanTrang } from "@/components/ui/phan-trang";
import { DialogBuocQuyTrinh } from "@/components/quy-trinh/dialog-buoc-quy-trinh";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { QUYEN } from "@/constants/quyen";
import { chuyenBuocSchema, suaQuyTrinhSchema, type BuocQuyTrinhFormValues, type ChuyenBuocFormValues, type SuaQuyTrinhFormValues } from "@/features/quy-trinh/schema/quy-trinh.schema";
import type { BuocQuyTrinhType, ChuyenBuocType } from "@/features/quy-trinh/type/quy-trinh.types";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useKhoiTaoQuyTrinh, useQuyTrinhBoPhan, useQuyTrinhMau, useSuaBuoc, useSuaQuyTrinh, useThemBuoc, useThemChuyenBuoc, useXoaBuoc, useXoaChuyenBuoc } from "@/hooks/use-quy-trinh";
import { usePermission } from "@/hooks/use-permission";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { zodResolver } from "@hookform/resolvers/zod";
import { AxiosError } from "axios";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";

type DialogLoai = "quy-trinh" | "buoc-moi" | "buoc-sua" | "chuyen-buoc" | null;

export default function QuanLyQuyTrinh() {
  const { coQuyenTaiBoPhan, laAdmin } = usePermission();
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((bp) => !bp.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.QUY_TRINH_XEM, bp.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const [trangDangXem, setTrangDangXem] = useState(1);
  const [boPhanId, setBoPhanId] = useState("");
  const dangXemMau = laAdmin && boPhanId === "__mau__";
  const quyTrinhQuery = useQuyTrinhBoPhan(dangXemMau || !boPhanId ? null : boPhanId);
  const mauQuery = useQuyTrinhMau(laAdmin);
  const quyTrinh = dangXemMau ? mauQuery.data : quyTrinhQuery.data;
  const query = dangXemMau ? mauQuery : quyTrinhQuery;
  const taoQuyTrinh = useKhoiTaoQuyTrinh();
  const [dialog, setDialog] = useState<DialogLoai>(null);
  const [buocDangSua, setBuocDangSua] = useState<BuocQuyTrinhType | null>(null);
  const [canXoaBuoc, setCanXoaBuoc] = useState<BuocQuyTrinhType | null>(null);
  const [canXoaChuyenBuoc, setCanXoaChuyenBuoc] = useState<ChuyenBuocType | null>(null);
  const dsBuocSapXep = useMemo(
    () => [...(quyTrinh?.buoc ?? [])].sort((a, b) => a.thuTu - b.thuTu),
    [quyTrinh?.buoc],
  );
  const duocTao = dangXemMau ? laAdmin : coQuyenTaiBoPhan(QUYEN.QUY_TRINH_TAO, boPhanId);
  const duocSua = dangXemMau ? laAdmin : coQuyenTaiBoPhan(QUYEN.QUY_TRINH_SUA, boPhanId);
  const duocXoa = dangXemMau ? laAdmin : coQuyenTaiBoPhan(QUYEN.QUY_TRINH_XOA, boPhanId);
  const suaQuyTrinh = useSuaQuyTrinh(quyTrinh?.id ?? "");
  const themBuoc = useThemBuoc(quyTrinh?.id ?? "");
  const suaBuoc = useSuaBuoc(quyTrinh?.id ?? "", buocDangSua?.id ?? "");
  const xoaBuoc = useXoaBuoc(quyTrinh?.id ?? "", canXoaBuoc?.id ?? "");
  const themChuyenBuoc = useThemChuyenBuoc(quyTrinh?.id ?? "");
  const xoaChuyenBuoc = useXoaChuyenBuoc(quyTrinh?.id ?? "", canXoaChuyenBuoc?.id ?? "");
  const formQuyTrinh = useForm<SuaQuyTrinhFormValues>({ resolver: zodResolver(suaQuyTrinhSchema), defaultValues: { ten: "", moTa: "" } });
  const formChuyenBuoc = useForm<ChuyenBuocFormValues>({ resolver: zodResolver(chuyenBuocSchema), defaultValues: { tuBuocId: "", denBuocId: "", nhan: "" } });

  useEffect(() => {
    if (dialog === "quy-trinh" && quyTrinh) formQuyTrinh.reset({ ten: quyTrinh.ten, moTa: quyTrinh.moTa ?? "" });
    if (dialog === "chuyen-buoc") formChuyenBuoc.reset({ tuBuocId: "", denBuocId: "", nhan: "" });
  }, [dialog, formChuyenBuoc, formQuyTrinh, quyTrinh]);

  const dongDialog = () => { setDialog(null); setBuocDangSua(null); };
  const taoBuoc = (values: BuocQuyTrinhFormValues) => {
    const body = { ...values, mau: values.mau || undefined };
    if (dialog === "buoc-sua") {
      suaBuoc.mutate(body, { onSuccess: dongDialog });
      return;
    }
    themBuoc.mutate(body, { onSuccess: dongDialog });
  };
  const la404 = query.isError && query.error instanceof AxiosError && query.error.response?.status === 404;
  const khongCoQuyTrinh = !dangXemMau && (la404 || (!!boPhanId && !query.isLoading && !query.isError && !quyTrinh));
  const loading = dangTaiBoPhan || query.isLoading;

  const dsChuyen = quyTrinh?.chuyenBuoc ?? [];
  const soTrangChuyen = Math.max(1, Math.ceil(dsChuyen.length / SO_DONG_BANG));
  const trangChuyen = Math.min(trangDangXem, soTrangChuyen);
  const dsChuyenTrang = dsChuyen.slice((trangChuyen - 1) * SO_DONG_BANG, trangChuyen * SO_DONG_BANG);

  if (loading) return <section className="flex flex-col gap-4 p-4"><Skeleton className="h-9 w-56" /><Skeleton className="h-10 w-full max-w-xl" /><Skeleton className="h-64 w-full" /><Skeleton className="h-40 w-full" /></section>;
  if (loiBoPhan) return <section className="space-y-3 p-4 text-sm text-muted-foreground"><p>Không thể tải danh sách bộ phận.</p><Button variant="outline" onClick={() => taiLaiBoPhan()}>Tải lại</Button></section>;
  if (query.isError && !la404) return <section className="space-y-3 p-4 text-sm text-muted-foreground"><p>Không thể tải quy trình.</p><Button variant="outline" onClick={() => query.refetch()}>Tải lại</Button></section>;

  return (
    <section className="flex flex-1 flex-col gap-3 p-4">
      <h1 className="text-xl font-semibold">Quy trình</h1>
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-border p-4">
        <Field className="min-w-56 flex-1 sm:max-w-sm"><FieldLabel htmlFor="quy-trinh-bo-phan">Phạm vi</FieldLabel><Select id="quy-trinh-bo-phan" value={boPhanId} onChange={(event) => setBoPhanId(event.target.value)}><option value="">Chọn bộ phận</option>{dsBoPhan.map((bp) => <option key={bp.id} value={bp.id}>{bp.ten}</option>)}{laAdmin && <option value="__mau__">Quy trình mẫu mặc định</option>}</Select></Field>
        {quyTrinh && <><div className="min-w-56 flex-1"><p className="font-medium">{quyTrinh.ten}</p><p className="text-sm text-muted-foreground">{quyTrinh.moTa || "Chưa có mô tả"}</p></div>{duocSua && <Button variant="outline" onClick={() => setDialog("quy-trinh")}><Pencil />Sửa thông tin</Button>}</>}
      </div>
      {!boPhanId && <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Chọn bộ phận để xem quy trình.</p>}
      {dangXemMau && !query.isLoading && !query.isError && !quyTrinh && <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Chưa có quy trình mẫu mặc định.</p>}
      {khongCoQuyTrinh && <div className="rounded-lg border border-dashed p-8 text-center"><p className="mb-3 text-sm text-muted-foreground">Bộ phận này chưa có quy trình.</p>{duocTao && <Button variant="default" disabled={taoQuyTrinh.isPending} onClick={() => taoQuyTrinh.mutate(boPhanId)}>{taoQuyTrinh.isPending ? "Đang khởi tạo..." : "Khởi tạo từ quy trình mẫu"}</Button>}</div>}
      {quyTrinh && <>
        <div className="space-y-2">
          <h2 className="font-medium">Các bước <span className="text-sm font-normal text-muted-foreground">({dsBuocSapXep.length})</span></h2>
          {!dsBuocSapXep.length && !duocTao && <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">Quy trình chưa có bước nào.</p>}
          {/* Nhiều bước thì tự xuống hàng, thẻ không bị ép nhỏ */}
          <ol className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-3">
            {dsBuocSapXep.map((buoc) => {
              const dangDung = (buoc._count?.nhiemVuTong ?? 0) + (buoc._count?.nguoiThucHien ?? 0);
              const khoaXoa = buoc.laBuocDau || dangDung > 0;
              return <li key={buoc.id} className="rounded-xl border border-t-4 border-border bg-card p-3 shadow-sm" style={{ borderTopColor: buoc.mau ?? undefined }}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground">Bước {buoc.thuTu}{buoc.laBuocDau ? " · Bước đầu" : buoc.laBuocCuoi ? " · Bước cuối" : ""}</span>
                  <HopThaoTac tieuDe={buoc.nhan} thaoTac={[
                    ...(duocSua ? [{ nhan: "Sửa", onClick: () => { setBuocDangSua(buoc); setDialog("buoc-sua"); } }] : []),
                    ...(duocXoa ? [{ nhan: "Xóa", nguyHiem: true, lyDoKhoa: khoaXoa ? (buoc.laBuocDau ? "Không thể xóa bước đầu." : "Bước đang được sử dụng.") : undefined, onClick: () => setCanXoaBuoc(buoc) }] : []),
                  ]} />
                </div>
                <p className="truncate font-semibold" title={buoc.nhan}>{buoc.nhan}</p>
                <p className="truncate font-mono text-xs text-muted-foreground" title={buoc.ten}>{buoc.ten}</p>
                <p className="mt-1 text-sm text-muted-foreground">Đang dùng: {dangDung}</p>
              </li>;
            })}
            {duocTao && <li className="flex"><Button type="button" variant="outline" className="h-full min-h-32 w-full rounded-xl border-dashed" onClick={() => setDialog("buoc-moi")}><Plus />Thêm bước</Button></li>}
          </ol>
        </div>
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b p-4"><h2 className="font-medium">Chuyển bước</h2>{duocTao && <Button variant="default" onClick={() => setDialog("chuyen-buoc")}><Plus />Thêm chuyển bước</Button>}</div>
          <Table><TableHeader><TableRow><TableHead>Chuyển bước</TableHead><TableHead>Nhãn hành động</TableHead><TableHead>Thao tác</TableHead></TableRow></TableHeader><TableBody>{!quyTrinh.chuyenBuoc.length ? <DongThongBao soCot={3}>Quy trình chưa có chuyển bước nào.</DongThongBao> : <>{dsChuyenTrang.map((chuyen) => <TableRow key={chuyen.id} className="h-11 [&>td]:py-0"><TableCell>{chuyen.tuBuoc.nhan} → {chuyen.denBuoc.nhan}</TableCell><TableCell>{chuyen.nhan || "—"}</TableCell><TableCell>{duocXoa && <Button variant="ghost" size="icon-sm" aria-label="Xóa chuyển bước" onClick={() => setCanXoaChuyenBuoc(chuyen)}><Trash2 /></Button>}</TableCell></TableRow>)}<DongTrong soDong={SO_DONG_BANG - dsChuyenTrang.length} soCot={3} /></>}</TableBody></Table>
        </div>
        <PhanTrang moTa={`${quyTrinh.chuyenBuoc.length} chuyển bước`} trang={trangChuyen} soTrang={soTrangChuyen} onDoiTrang={setTrangDangXem} />
      </>}

      <Dialog open={dialog === "quy-trinh" || dialog === "chuyen-buoc"} onOpenChange={(open) => { if (!open) dongDialog(); }}><DialogContent><DialogHeader><DialogTitle>{dialog === "quy-trinh" ? "Sửa thông tin quy trình" : "Thêm chuyển bước"}</DialogTitle><DialogDescription>Cập nhật thông tin quy trình.</DialogDescription></DialogHeader>
        {dialog === "quy-trinh" && <form className="space-y-4" onSubmit={formQuyTrinh.handleSubmit((values) => suaQuyTrinh.mutate({ ...values, moTa: values.moTa || undefined }, { onSuccess: dongDialog }))}><FieldGroup><Field><FieldLabel htmlFor="quy-trinh-ten">Tên quy trình</FieldLabel><Input id="quy-trinh-ten" {...formQuyTrinh.register("ten")} /><FieldError errors={[formQuyTrinh.formState.errors.ten]} /></Field><Field><FieldLabel htmlFor="quy-trinh-mo-ta">Mô tả</FieldLabel><textarea id="quy-trinh-mo-ta" rows={3} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm" {...formQuyTrinh.register("moTa")} /></Field></FieldGroup><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={dongDialog}>Hủy</Button><Button type="submit" disabled={suaQuyTrinh.isPending}>Lưu thay đổi</Button></div></form>}
        {dialog === "chuyen-buoc" && <form className="space-y-4" onSubmit={formChuyenBuoc.handleSubmit((values) => themChuyenBuoc.mutate({ ...values, nhan: values.nhan || undefined }, { onSuccess: dongDialog }))}><FieldGroup><Field><FieldLabel htmlFor="chuyen-tu">Bước nguồn</FieldLabel><Controller control={formChuyenBuoc.control} name="tuBuocId" render={({ field }) => <Select id="chuyen-tu" value={field.value} onChange={field.onChange}><option value="">Chọn bước nguồn</option>{quyTrinh?.buoc.map((buoc) => <option key={buoc.id} value={buoc.id}>{buoc.nhan} ({buoc.ten})</option>)}</Select>} /><FieldError errors={[formChuyenBuoc.formState.errors.tuBuocId]} /></Field><Field><FieldLabel htmlFor="chuyen-den">Bước đích</FieldLabel><Controller control={formChuyenBuoc.control} name="denBuocId" render={({ field }) => <Select id="chuyen-den" value={field.value} onChange={field.onChange}><option value="">Chọn bước đích</option>{quyTrinh?.buoc.map((buoc) => <option key={buoc.id} value={buoc.id}>{buoc.nhan} ({buoc.ten})</option>)}</Select>} /><FieldError errors={[formChuyenBuoc.formState.errors.denBuocId]} /></Field><Field><FieldLabel htmlFor="chuyen-nhan">Nhãn hành động</FieldLabel><Input id="chuyen-nhan" {...formChuyenBuoc.register("nhan")} /><FieldError errors={[formChuyenBuoc.formState.errors.nhan]} /></Field></FieldGroup><div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={dongDialog}>Hủy</Button><Button type="submit" disabled={themChuyenBuoc.isPending}>Thêm chuyển bước</Button></div></form>}
      </DialogContent></Dialog>
      <DialogBuocQuyTrinh
        open={dialog === "buoc-moi" || dialog === "buoc-sua"}
        cheDo={dialog === "buoc-sua" ? "sua" : "tao"}
        buoc={buocDangSua}
        thuTuMacDinh={(dsBuocSapXep.at(-1)?.thuTu ?? 0) + 1}
        dangLuu={themBuoc.isPending || suaBuoc.isPending}
        onOpenChange={(open) => { if (!open) dongDialog(); }}
        onSubmit={taoBuoc}
      />
      <Dialog open={!!canXoaBuoc} onOpenChange={(open) => { if (!open && !xoaBuoc.isPending) setCanXoaBuoc(null); }}><DialogContent><DialogHeader><DialogTitle>Xóa bước?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa bước “{canXoaBuoc?.nhan}” không? Thao tác này không thể hoàn tác.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setCanXoaBuoc(null)} disabled={xoaBuoc.isPending}>Hủy</Button><Button variant="destructive" disabled={xoaBuoc.isPending} onClick={() => xoaBuoc.mutate(undefined, { onSuccess: () => setCanXoaBuoc(null) })}>Xóa bước</Button></div></DialogContent></Dialog>
      <Dialog open={!!canXoaChuyenBuoc} onOpenChange={(open) => { if (!open && !xoaChuyenBuoc.isPending) setCanXoaChuyenBuoc(null); }}><DialogContent><DialogHeader><DialogTitle>Xóa chuyển bước?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa chuyển bước “{canXoaChuyenBuoc?.tuBuoc.nhan} → {canXoaChuyenBuoc?.denBuoc.nhan}” không?</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setCanXoaChuyenBuoc(null)} disabled={xoaChuyenBuoc.isPending}>Hủy</Button><Button variant="destructive" disabled={xoaChuyenBuoc.isPending} onClick={() => xoaChuyenBuoc.mutate(undefined, { onSuccess: () => setCanXoaChuyenBuoc(null) })}>Xóa chuyển bước</Button></div></DialogContent></Dialog>
    </section>
  );
}
