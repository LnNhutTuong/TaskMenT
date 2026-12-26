"use client";

import BangChiSo from "@/components/chi-so/bang-chi-so";
import DialogChiSo from "@/components/chi-so/dialog-chi-so";
import ThanhCongCuChiSo from "@/components/chi-so/thanh-cong-cu-chi-so";
import { Button } from "@/components/ui/button";
import { SO_DONG_BANG } from "@/components/ui/bang-co-dinh";
import { PhanTrang } from "@/components/ui/phan-trang";
import { TheSoLieu } from "@/components/ui/the-so-lieu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QUYEN } from "@/constants/quyen";
import type { ChiSoType, NhomChiSo, QueryChiSoType } from "@/features/chi-so/type/chí-so.type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermission } from "@/hooks/use-permission";
import { useGetDs, useXoaChiSo } from "@/hooks/user-chi-so";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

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

  // Đổi bộ lọc thì quay về trang 1
  const khoaLoc = [tuKhoa, boPhanId, nhom].join("|");
  const [viTri, setViTri] = useState({ khoaLoc, trang: 1 });
  const soTrang = Math.max(1, Math.ceil(dsChiSo.length / SO_DONG_BANG));
  const trang = viTri.khoaLoc === khoaLoc ? Math.min(viTri.trang, soTrang) : 1;
  const dsChiSoTrang = dsChiSo.slice((trang - 1) * SO_DONG_BANG, trang * SO_DONG_BANG);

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
    <section className="flex flex-1 flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className="text-xl font-semibold">Chỉ số KPI</h1><p className="text-sm text-muted-foreground">Chỉ số là các biến dùng để tính KPI</p></div>
      {coQuyen(QUYEN.CHI_SO_TAO) && <Button type="button" size="lg" onClick={() => setMoDialogTao(true)}><Plus />Thêm chỉ số</Button>}
    </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { nhan: "Tổng chỉ số KPI", moTa: "Theo bộ lọc hiện tại", giaTri: data?.count ?? 0 },
          { nhan: "Chỉ số có dữ liệu ghi nhận", moTa: `${dsChiSo.length - soChiSoCoGiaTri} chưa dùng`, giaTri: soChiSoCoGiaTri },
          { nhan: "Tổng lượt ghi nhận giá trị", moTa: "Trong các nhiệm vụ", giaTri: tongGiaTriDaGhiNhan },
          { nhan: "Bộ phận có chỉ số KPI", moTa: "Khoa, phòng, bộ môn", giaTri: soBoPhanCoChiSo },
        ].map((muc) => <TheSoLieu key={muc.nhan} {...muc} isLoading={isLoading} />)}
      </div>
      <ThanhCongCuChiSo
        tuKhoa={tuKhoa}
        boPhanId={boPhanId}
        nhom={nhom}
        dsBoPhan={dsBoPhan}
       
        onTuKhoaChange={setTuKhoa}
        onBoPhanChange={setBoPhanId}
        onNhomChange={setNhom}
       
      />
      {dangTaiBoPhan && <p className="text-sm text-muted-foreground">Đang tải danh sách bộ phận...</p>}
      {loiTaiBoPhan && <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách bộ phận.</span><Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại</Button></div>}
      <div className="overflow-x-auto rounded-lg border border-border">
        <BangChiSo dsChiSo={dsChiSoTrang} isLoading={isLoading} isError={isError} onThuLai={() => { void refetch(); }} onSua={setChiSoDangSua} onXoa={setChiSoCanXoa} coQuyenTaiBoPhan={coQuyenTaiBoPhan} />
      </div>
      <PhanTrang moTa={`${data?.count ?? 0} chỉ số`} trang={trang} soTrang={soTrang} onDoiTrang={(moi) => setViTri({ khoaLoc, trang: moi })} />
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
