"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PhanTrang } from "@/components/ui/phan-trang";
import { Skeleton } from "@/components/ui/skeleton";
import { dinhDangNgay, HienThiTrangThai } from "@/components/van-ban/quan-ly-van-ban";
import { lienKetVanBanSchema, type LienKetVanBanValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import { TrangThaiVanBan } from "@/features/van-ban/type/van-ban.type";
import { useDebounce } from "@/hooks/use-debounce";
import { useLienKetVanBan } from "@/hooks/use-nhiem-vu";
import { useDsVanBan } from "@/hooks/use-van-ban";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";

const SO_DONG_MOI_TRANG = 5;

type NoiDungProps = {
  nhiemVuId: string;
  dsIdDaLienKet: string[];
  onDong: () => void;
};

type Props = Omit<NoiDungProps, "onDong"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function DsVanBanChon({ tuKhoa, trang, onDoiTrang, dsIdDaLienKet, value, onValueChange }: {
  tuKhoa: string;
  trang: number;
  onDoiTrang: (trang: number) => void;
  dsIdDaLienKet: string[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  const { data, isLoading, isError, refetch } = useDsVanBan({ tuKhoa: tuKhoa || undefined, trangThai: TrangThaiVanBan.CON_HIEU_LUC, page: trang, limit: SO_DONG_MOI_TRANG });

  if (isLoading) return <div className="space-y-2" aria-label="Đang tải danh sách văn bản">{Array.from({ length: SO_DONG_MOI_TRANG }, (_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>;

  if (isError) return <div className="flex h-80 flex-col items-center justify-center gap-3 rounded-lg border border-border text-sm text-muted-foreground"><p>Không thể tải danh sách văn bản.</p><Button type="button" variant="outline" onClick={() => refetch()}>Thử lại</Button></div>;

  if (!data?.dsVanBan.length) return <div className="flex h-80 items-center justify-center rounded-lg border border-border px-4 text-center text-sm text-muted-foreground">{tuKhoa ? "Không tìm thấy văn bản còn hiệu lực phù hợp." : "Chưa có văn bản còn hiệu lực."}</div>;

  return (
    <div className="space-y-3">
      <ul role="radiogroup" aria-label="Văn bản còn hiệu lực" className="min-h-[20.5rem] divide-y divide-border overflow-hidden rounded-lg border border-border">
        {data.dsVanBan.map((vanBan) => {
          const daLienKet = dsIdDaLienKet.includes(vanBan.id);
          return (
            <li key={vanBan.id}>
              <label className="flex h-16 cursor-pointer items-center gap-3 px-3 hover:bg-muted/50 has-checked:bg-muted has-disabled:cursor-not-allowed has-disabled:opacity-60">
                <input type="radio" name="vanBanId" className="size-4 shrink-0 accent-blue-900" value={vanBan.id} checked={value === vanBan.id} disabled={daLienKet} onChange={() => onValueChange(vanBan.id)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium" title={vanBan.trichYeu}>{vanBan.trichYeu}</span>
                  <span className="block truncate text-xs text-muted-foreground">{vanBan.soHieu || "Chưa có số hiệu"} · {dinhDangNgay(vanBan.ngayBanHanh)} · {vanBan.boPhanQuanLy?.ten ?? "—"}</span>
                </span>
                {daLienKet ? <Badge variant="secondary" className="shrink-0">Đã liên kết</Badge> : <span className="hidden shrink-0 sm:block"><HienThiTrangThai trangThai={vanBan.trangThai} /></span>}
              </label>
            </li>
          );
        })}
      </ul>
      <PhanTrang moTa={`${data.total} văn bản còn hiệu lực`} trang={trang} soTrang={Math.max(1, Math.ceil(data.total / SO_DONG_MOI_TRANG))} onDoiTrang={onDoiTrang} />
    </div>
  );
}

function NoiDungLienKet({ nhiemVuId, dsIdDaLienKet, onDong }: NoiDungProps) {
  const [tuKhoa, setTuKhoa] = useState("");
  const [trang, setTrang] = useState(1);
  const tuKhoaTre = useDebounce(tuKhoa, 400);
  const form = useForm<LienKetVanBanValues>({ resolver: zodResolver(lienKetVanBanSchema), defaultValues: { vanBanId: "" } });
  const lienKet = useLienKetVanBan(nhiemVuId);

  // Đổi từ khóa hoặc trang thì bỏ chọn, tránh liên kết nhầm văn bản không còn thấy trên màn hình
  const boChon = () => form.resetField("vanBanId");

  const xuLyLienKet = (giaTri: LienKetVanBanValues) => {
    lienKet.mutate(giaTri, { onSuccess: onDong });
  };

  return (
    <form onSubmit={form.handleSubmit(xuLyLienKet)} className="min-w-0 space-y-3">
      <Input aria-label="Tìm văn bản theo số hiệu hoặc trích yếu" placeholder="Tìm theo số hiệu hoặc trích yếu..." maxLength={100} value={tuKhoa} onChange={(event) => { setTuKhoa(event.target.value); setTrang(1); boChon(); }} />
      <Controller control={form.control} name="vanBanId" render={({ field }) => <DsVanBanChon tuKhoa={tuKhoaTre.trim()} trang={trang} onDoiTrang={(trangMoi) => { setTrang(trangMoi); boChon(); }} dsIdDaLienKet={dsIdDaLienKet} value={field.value} onValueChange={field.onChange} />} />
      <FieldError errors={[form.formState.errors.vanBanId]} />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDong} disabled={lienKet.isPending}>Hủy</Button>
        <Button type="submit" variant="create" disabled={lienKet.isPending}>{lienKet.isPending ? "Đang liên kết..." : "Liên kết"}</Button>
      </div>
    </form>
  );
}

export default function DialogLienKetVanBan({ open, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-2xl overflow-y-auto p-5 sm:p-6">
        <DialogHeader className="mb-4 pr-8">
          <DialogTitle>Liên kết văn bản căn cứ</DialogTitle>
          <DialogDescription>Chọn một văn bản còn hiệu lực, có thể thuộc bộ phận khác.</DialogDescription>
        </DialogHeader>
        <NoiDungLienKet {...props} onDong={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
