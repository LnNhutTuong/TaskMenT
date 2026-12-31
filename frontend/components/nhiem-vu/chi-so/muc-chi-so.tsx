"use client";

import DialogNhapChiSo from "@/components/nhiem-vu/dialog/dialog-nhap-chi-so";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { QUYEN } from "@/constants/quyen";
import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";
import type { NhapChiSoFormValues } from "@/features/nhiem-vu/schema/nhiem-vu.zod";
import type { NhiemVuChiTietType, NhiemVuNguoiThucHienType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { useNhapKetQua, useNhapMucTieu } from "@/hooks/use-nhiem-vu";
import { usePermission } from "@/hooks/use-permission";
import { useGetDs as useDsChiSo } from "@/hooks/user-chi-so";
import { useState } from "react";

function layGiaTri(nguoi?: NhiemVuNguoiThucHienType) {
  return new Map(nguoi?.giaTriChiSo.map((item) => [item.chiSo.khoa, item.giaTri]));
}

function DsGiaTri({ dsChiSo, giaTri }: { dsChiSo: ChiSoType[]; giaTri: Map<string, number> }) {
  return (
    <dl className="space-y-1 text-sm">
      {dsChiSo.map((chiSo) => {
        const so = giaTri.get(chiSo.khoa);
        return (
          <div key={chiSo.id} className="flex justify-between gap-3">
            <dt className="min-w-0 break-words text-muted-foreground">{chiSo.ten}</dt>
            <dd className={`shrink-0 text-right tabular-nums ${so === undefined ? "text-amber-700" : "font-medium"}`}>
              {so === undefined ? "Chưa nhập" : `${so.toLocaleString("vi-VN")}${chiSo.donViDo ? ` ${chiSo.donViDo}` : ""}`}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export default function MucChiSo({ nhiemVu, chiXem }: { nhiemVu: NhiemVuChiTietType; chiXem: boolean }) {
  const { coQuyenTaiBoPhan } = usePermission();
  const { data, isLoading, isError, refetch } = useDsChiSo({ boPhanId: nhiemVu.boPhanQuanLyId });
  const [moMucTieu, setMoMucTieu] = useState(false);
  const [nguoiNhap, setNguoiNhap] = useState<NhiemVuNguoiThucHienType | null>(null);
  const nhapMucTieu = useNhapMucTieu(nhiemVu.id);
  const nhapKetQua = useNhapKetQua(nhiemVu.id, nguoiNhap?.nguoiDung.id ?? "");

  if (!nhiemVu.congThuc) return null;

  // Chỉ số cần nhập là các biến xuất hiện trong công thức
  const congThuc: { bieuThuc: string; bieuThucToiDa?: string | null } = nhiemVu.congThuc;
  const bien = new Set(`${congThuc.bieuThuc} ${congThuc.bieuThucToiDa ?? ""}`.match(/\b[A-Za-z_]\w*\b/g));
  const dsChiSo: ChiSoType[] = (data?.data ?? []).filter((chiSo: ChiSoType) => chiSo.boPhanId === nhiemVu.boPhanQuanLyId && bien.has(chiSo.khoa));
  const dsMucTieu = dsChiSo.filter((chiSo) => chiSo.nhom === "MUC_TIEU");
  const dsKetQua = dsChiSo.filter((chiSo) => chiSo.nhom === "KET_QUA");
  const dsNguoi = nhiemVu.nguoiThucHien;
  // Mục tiêu dùng chung, backend chép cho từng người
  const mucTieuDaNhap = layGiaTri(dsNguoi.find((nguoi) => nguoi.giaTriChiSo.some((item) => item.chiSo.nhom === "MUC_TIEU")));
  const duocNhap = !chiXem && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_NHAP_CHI_SO, nhiemVu.boPhanQuanLyId);

  const noiDung = () => {
    if (isLoading) return <div className="space-y-2"><Skeleton className="h-20 w-full" /><Skeleton className="h-20 w-full" /></div>;
    if (isError) return <Card className="space-y-3 p-5 text-center text-sm text-muted-foreground"><p>Không thể tải danh sách chỉ số.</p><Button type="button" variant="outline" onClick={() => { void refetch(); }}>Thử lại</Button></Card>;
    if (!dsChiSo.length) return <Card className="p-5 text-center text-sm text-muted-foreground">Công thức này không có chỉ số nào để nhập.</Card>;
    if (!dsNguoi.length) return <Card className="p-5 text-center text-sm text-muted-foreground">Giao việc cho ít nhất một người rồi mới nhập chỉ số.</Card>;

    return (
      <div className="space-y-2">
        {dsMucTieu.length > 0 && (
          <Card className="space-y-2 p-3">
            <p className="text-sm font-medium">Mục tiêu (chung cho mọi người)</p>
            <DsGiaTri dsChiSo={dsMucTieu} giaTri={mucTieuDaNhap} />
            {duocNhap && <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setMoMucTieu(true)}>{mucTieuDaNhap.size ? "Sửa mục tiêu" : "Nhập mục tiêu"}</Button>}
          </Card>
        )}
        {dsKetQua.length > 0 && dsNguoi.map((nguoi) => {
          const giaTri = layGiaTri(nguoi);
          const daNhap = dsKetQua.some((chiSo) => giaTri.has(chiSo.khoa));
          return (
            <Card key={nguoi.nguoiDung.id} className="space-y-2 p-3">
              <p className="text-sm font-medium">Kết quả của {nguoi.nguoiDung.ten}</p>
              <DsGiaTri dsChiSo={dsKetQua} giaTri={giaTri} />
              {duocNhap && (nguoi.buocQuyTrinh?.laBuocCuoi
                ? <Button type="button" variant="outline" size="lg" className="w-full" aria-label={`${daNhap ? "Sửa" : "Nhập"} kết quả của ${nguoi.nguoiDung.ten}`} onClick={() => setNguoiNhap(nguoi)}>{daNhap ? "Sửa kết quả" : "Nhập kết quả"}</Button>
                : <p className="text-xs text-muted-foreground">Nhập được khi người này đã làm xong.</p>)}
            </Card>
          );
        })}
      </div>
    );
  };

  const luuMucTieu = (body: NhapChiSoFormValues) => nhapMucTieu.mutate(body, { onSuccess: () => setMoMucTieu(false) });
  const luuKetQua = (body: NhapChiSoFormValues) => nhapKetQua.mutate(body, { onSuccess: () => setNguoiNhap(null) });

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h3 className="font-medium">Chỉ số</h3>
      {noiDung()}
      <DialogNhapChiSo open={moMucTieu && duocNhap} tieuDe="Nhập mục tiêu" moTa="Áp dụng cho mọi người thực hiện." dsChiSo={dsMucTieu} giaTriDaNhap={mucTieuDaNhap} dangLuu={nhapMucTieu.isPending} onDong={() => setMoMucTieu(false)} onLuu={luuMucTieu} />
      <DialogNhapChiSo open={!!nguoiNhap && duocNhap} tieuDe="Nhập kết quả" moTa={nguoiNhap?.nguoiDung.ten ?? ""} dsChiSo={dsKetQua} giaTriDaNhap={layGiaTri(nguoiNhap ?? undefined)} dangLuu={nhapKetQua.isPending} onDong={() => setNguoiNhap(null)} onLuu={luuKetQua} />
    </section>
  );
}
