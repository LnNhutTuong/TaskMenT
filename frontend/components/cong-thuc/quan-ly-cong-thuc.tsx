"use client";

import BangCongThuc from "@/components/cong-thuc/bang-cong-thuc";
import DialogCongThuc from "@/components/cong-thuc/dialog-cong-thuc";
import ThanhCongCuCongThuc from "@/components/cong-thuc/thanh-cong-cu-cong-thuc";
import { Button } from "@/components/ui/button";
import { SO_DONG_BANG } from "@/components/ui/bang-co-dinh";
import { PhanTrang } from "@/components/ui/phan-trang";
import { TheSoLieu } from "@/components/ui/the-so-lieu";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { QUYEN } from "@/constants/quyen";
import type { CapApDungCongThuc, CongThucType, QueryCongThucType } from "@/features/cong-thuc/type/cong-thuc-type";
import { useCayBoPhan } from "@/hooks/use-bo-phan";
import { useDebounce } from "@/hooks/use-debounce";
import { usePermission } from "@/hooks/use-permission";
import { useDsCongThuc, useXoaCongThuc } from "@/hooks/use-cong-thuc";
import { useGetDs as useDsChiSo } from "@/hooks/user-chi-so";
import { hienThiBieuThucGon, taoChiSoBieuThuc } from "@/features/cong-thuc/utils/bieu-thuc-cong-thuc";
import { lamPhang } from "@/utils/bo-phan/lam-phang-ds-bo-phan";
import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

export default function QuanLyCongThuc() {
  const { coQuyen, coQuyenTaiBoPhan } = usePermission();
  const { data: cayBoPhan, isLoading: dangTaiBoPhan, isError: loiTaiBoPhan, refetch: taiLaiBoPhan } = useCayBoPhan(false);
  const dsBoPhan = useMemo(() => lamPhang(cayBoPhan ?? []).filter((boPhan) => !boPhan.ngungHoatDong && coQuyenTaiBoPhan(QUYEN.CONG_THUC_XEM, boPhan.id)), [cayBoPhan, coQuyenTaiBoPhan]);
  const [tuKhoa, setTuKhoa] = useState("");
  const [boPhanId, setBoPhanId] = useState("");
  const [capApDung, setCapApDung] = useState<CapApDungCongThuc | "">("");
  const [moDialogTao, setMoDialogTao] = useState(false);
  const [congThucDangSua, setCongThucDangSua] = useState<CongThucType | null>(null);
  const [congThucCanXoa, setCongThucCanXoa] = useState<CongThucType | null>(null);
  const [congThucDangXem, setCongThucDangXem] = useState<CongThucType | null>(null);
  const tuKhoaDebounce = useDebounce(tuKhoa, 400);
  const params: QueryCongThucType = { tuKhoa: tuKhoaDebounce.trim() || undefined, boPhanId: boPhanId || undefined, capApDung: capApDung || undefined };
  const { data, isLoading, isError, refetch } = useDsCongThuc(params);
  const { data: ketQuaChiSo, isLoading: dangTaiChiSo } = useDsChiSo({});
  const dsChiSo = useMemo(() => taoChiSoBieuThuc(ketQuaChiSo?.data ?? []), [ketQuaChiSo?.data]);
  const xoaCongThuc = useXoaCongThuc();
  const dsCongThuc = data?.data ?? [];
  const soCongThucDangDuocDung = dsCongThuc.filter((item) => (item._count?.nhiemVu ?? 0) + (item._count?.cauHinhKy ?? 0) > 0).length;
  const soCongThucChoNhiemVu = dsCongThuc.filter((item) => item.capApDung === "NHIEM_VU").length;
  const soCongThucChoKy = dsCongThuc.filter((item) => item.capApDung === "KY").length;

  // Đổi bộ lọc thì quay về trang 1
  const khoaLoc = [tuKhoa, boPhanId, capApDung].join("|");
  const [viTri, setViTri] = useState({ khoaLoc, trang: 1 });
  const soTrang = Math.max(1, Math.ceil(dsCongThuc.length / SO_DONG_BANG));
  const trang = viTri.khoaLoc === khoaLoc ? Math.min(viTri.trang, soTrang) : 1;
  const dsCongThucTrang = dsCongThuc.slice((trang - 1) * SO_DONG_BANG, trang * SO_DONG_BANG);

  const dongDialogCongThuc = (open: boolean) => { if (!open) { setMoDialogTao(false); setCongThucDangSua(null); } };
  const xacNhanXoa = () => { if (!congThucCanXoa) return; xoaCongThuc.mutate(congThucCanXoa.id, { onSuccess: () => setCongThucCanXoa(null) }); };

  return <section className="flex flex-1 flex-col gap-3 p-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h1 className="text-xl font-semibold">Công thức KPI</h1><p className="text-sm text-muted-foreground">Danh sách công thức KPI theo bộ phận</p></div>
      {coQuyen(QUYEN.CONG_THUC_TAO) && <Button type="button" size="lg" onClick={() => setMoDialogTao(true)}><Plus />Thêm công thức</Button>}
    </div>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[
      { nhan: "Tổng công thức KPI", moTa: "Theo bộ lọc hiện tại", giaTri: data?.count ?? 0 },
      { nhan: "Công thức áp dụng cho nhiệm vụ", moTa: "Tính điểm từng việc", giaTri: soCongThucChoNhiemVu },
      { nhan: "Công thức áp dụng cho kỳ", moTa: "Tính điểm cả kỳ", giaTri: soCongThucChoKy },
      { nhan: "Công thức đang được dùng", moTa: "Không xóa được", giaTri: soCongThucDangDuocDung },
    ].map((muc) => <TheSoLieu key={muc.nhan} {...muc} isLoading={isLoading} />)}</div>
    <ThanhCongCuCongThuc tuKhoa={tuKhoa} boPhanId={boPhanId} capApDung={capApDung} dsBoPhan={dsBoPhan} onTuKhoaChange={setTuKhoa} onBoPhanChange={setBoPhanId} onCapApDungChange={setCapApDung} />
    {dangTaiBoPhan && <p className="text-sm text-muted-foreground">Đang tải danh sách bộ phận...</p>}
    {loiTaiBoPhan && <div className="flex flex-wrap items-center gap-2 text-sm text-destructive"><span>Không thể tải danh sách bộ phận.</span><Button type="button" variant="outline" size="sm" onClick={() => taiLaiBoPhan()}>Tải lại</Button></div>}
    <div className="overflow-x-auto rounded-lg border border-border"><BangCongThuc dsCongThuc={dsCongThucTrang} dsChiSo={dsChiSo} isLoading={isLoading || dangTaiChiSo} isError={isError} onThuLai={() => { void refetch(); }} onXem={setCongThucDangXem} onSua={setCongThucDangSua} onXoa={setCongThucCanXoa} coQuyenTaiBoPhan={coQuyenTaiBoPhan} /></div>
    <PhanTrang moTa={`${data?.count ?? 0} công thức`} trang={trang} soTrang={soTrang} onDoiTrang={(moi) => setViTri({ khoaLoc, trang: moi })} />
    <DialogCongThuc open={moDialogTao || !!congThucDangSua} onOpenChange={dongDialogCongThuc} congThucDangSua={congThucDangSua} boPhanIdMacDinh={coQuyenTaiBoPhan(QUYEN.CONG_THUC_TAO, boPhanId) ? boPhanId : ""} />
    <Dialog open={!!congThucDangXem} onOpenChange={(open) => { if (!open) setCongThucDangXem(null); }}><DialogContent><DialogHeader><DialogTitle>Biểu thức tính điểm</DialogTitle><DialogDescription>{congThucDangXem?.ten}</DialogDescription></DialogHeader><code className="block break-words rounded bg-muted p-3 font-mono text-sm leading-6">{congThucDangXem && hienThiBieuThucGon(congThucDangXem, dsChiSo)}</code></DialogContent></Dialog>
    <Dialog open={!!congThucCanXoa} onOpenChange={(open) => { if (!open && !xoaCongThuc.isPending) setCongThucCanXoa(null); }}><DialogContent><DialogHeader><DialogTitle>Xóa công thức?</DialogTitle><DialogDescription>Bạn có chắc muốn xóa công thức “{congThucCanXoa?.ten}” không? Thao tác này không thể hoàn tác.</DialogDescription></DialogHeader><div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={() => setCongThucCanXoa(null)} disabled={xoaCongThuc.isPending}>Hủy</Button><Button type="button" variant="destructive" onClick={xacNhanXoa} disabled={xoaCongThuc.isPending}>{xoaCongThuc.isPending ? "Đang xóa..." : "Xóa công thức"}</Button></div></DialogContent></Dialog>
  </section>;
}
