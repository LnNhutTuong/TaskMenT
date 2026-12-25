"use client";

import BangChiSo from "@/components/chi-so/bang-chi-so";
import DialogChiSo from "@/components/chi-so/dialog-chi-so";
import ThanhCongCuChiSo from "@/components/chi-so/thanh-cong-cu-chi-so";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QUYEN } from "@/constants/quyen";
import type { ChiSoType, NhomChiSo, QueryChiSoType } from "@/features/chi-so/type/chí-so.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermission } from "@/hooks/use-permission";
import { useGetDs, useXoaChiSo } from "@/hooks/user-chi-so";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function QuanLyChiSo() {
  const { coQuyen, coQuyenTaiBoPhan } = usePermission();
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiTaiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.CHI_SO_XEM, boPhan.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const [tuKhoa, setTuKhoa] = useState("");
  const [boPhanId, setBoPhanId] = useState("");
  const [nhom, setNhom] = useState<NhomChiSo | "">(""); 
  const [moDialogTao, setMoDialogTao] = useState(false);
  const [chiSoDangSua, setChiSoDangSua] = useState<ChiSoType | null>(null);
  const [chiSoCanXoa, setChiSoCanXoa] = useState<ChiSoType | null>(null);
  const tuKhoaDebounce = useDebounce(tuKhoa, 400);
  const params: QueryChiSoType = { tuKhoa: tuKhoaDebounce.trim() || undefined, boPhanId: boPhanId || undefined, nhom: nhom || undefined };
  const { data, isLoading, isError, refetch } = useGetDs(params);
  const xoaChiSo = useXoaChiSo(chiSoCanXoa?.id ?? "");
  const dsChiSo: ChiSoType[] = data?.data ?? [];
  const soChiSoCoGiaTri = dsChiSo.filter((chiSo) => chiSo._count.giaTriChiSo > 0).length;
  const tongGiaTriDaGhiNhan = dsChiSo.reduce((tong, chiSo) => tong + chiSo._count.giaTriChiSo, 0);
  const soBoPhanCoChiSo = new Set(dsChiSo.map((chiSo) => chiSo.boPhanId)).size;

  const dongDialogChiSo = (open: boolean) => {
    if (!open) {
      setMoDialogTao(false);
      setChiSoDangSua(null);
    }
  };
  const xacNhanXoa = () => {
    xoaChiSo.mutate(undefined, { onSuccess: () => setChiSoCanXoa(null) });
  };

  return (
    <section className="flex min-h-full flex-col gap-4 p-4">
      <h1 className="text-lg font-semibold">Chỉ số KPI</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { nhan: "Tổng chỉ số KPI", giaTri: data?.count ?? 0 },
          { nhan: "Chỉ số có dữ liệu ghi nhận", giaTri: soChiSoCoGiaTri },
          { nhan: "Tổng lượt ghi nhận giá trị", giaTri: tongGiaTriDaGhiNhan },
          { nhan: "Bộ phận có chỉ số KPI", giaTri: soBoPhanCoChiSo },
        ].map((muc) => <Card key={muc.nhan} className="p-4"><p className="text-sm text-muted-foreground">{muc.nhan}</p>{isLoading ? <Skeleton className="mt-2 h-7 w-12" /> : <p className="mt-2 text-2xl font-semibold tabular-nums">{muc.giaTri}</p>}</Card>)}
      </div>
      <ThanhCongCuChiSo
        tuKhoa={tuKhoa}
        boPhanId={boPhanId}
        nhom={nhom}
        dsBoPhan={dsBoPhan}
        coQuyenTao={coQuyen(QUYEN.CHI_SO_TAO)}
        onTuKhoaChange={setTuKhoa}
        onBoPhanChange={setBoPhanId}
        onNhomChange={setNhom}
        onTao={() => setMoDialogTao(true)}
      />
      {dangTaiBoPhan && <p className="text-sm text-muted-foreground">Đang tải danh sách bộ phận...</p>}
      {loiTaiBoPhan && <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách bộ phận.</span><Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại</Button></div>}
      <div className="overflow-x-auto rounded-lg border border-border">
        <BangChiSo dsChiSo={dsChiSo} isLoading={isLoading} isError={isError} onThuLai={() => { void refetch(); }} onSua={setChiSoDangSua} onXoa={setChiSoCanXoa} coQuyenTaiBoPhan={coQuyenTaiBoPhan} />
      </div>
      <p className="border-t pt-3 text-sm text-muted-foreground">{data?.count ?? 0} chỉ số</p>
      <DialogChiSo open={moDialogTao || !!chiSoDangSua} onOpenChange={dongDialogChiSo} chiSoDangSua={chiSoDangSua} boPhanIdMacDinh={coQuyenTaiBoPhan(QUYEN.CHI_SO_TAO, boPhanId) ? boPhanId : ""} />
      <Dialog open={!!chiSoCanXoa} onOpenChange={(open) => { if (!open && !xoaChiSo.isPending) setChiSoCanXoa(null); }}>
        <DialogContent>
          <DialogHeader><DialogTitle>Xóa chỉ số?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa chỉ số “{chiSoCanXoa?.ten}” không? Thao tác này không thể hoàn tác.</DialogDescription></DialogHeader>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setChiSoCanXoa(null)} disabled={xoaChiSo.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanXoa} disabled={xoaChiSo.isPending}>{xoaChiSo.isPending ? "Đang xóa..." : "Xóa chỉ số"}</Button></div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
