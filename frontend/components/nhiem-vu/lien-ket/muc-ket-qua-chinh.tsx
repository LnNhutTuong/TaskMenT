"use client";

import DialogGoLienKet from "@/components/nhiem-vu/dialog/dialog-go-lien-ket";
import DialogLienKetKetQua from "@/components/nhiem-vu/dialog/dialog-lien-ket-ket-qua";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { QUYEN } from "@/constants/quyen";
import type { KetQuaChinhLienKetType, NhiemVuChiTietType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { useGoKetQuaChinh } from "@/hooks/use-nhiem-vu";
import { usePermission } from "@/hooks/use-permission";
import { dinhDangGiaTriTienDo } from "@/utils/muc-tieu/mau-tien-do";
import { Plus } from "lucide-react";
import { useState } from "react";

export default function MucKetQuaChinh({ nhiemVu, chiXem }: { nhiemVu: NhiemVuChiTietType; chiXem: boolean }) {
  const { coQuyenTaiBoPhan } = usePermission();
  const [moDialog, setMoDialog] = useState(false);
  const [canGo, setCanGo] = useState<KetQuaChinhLienKetType | null>(null);
  const goLienKet = useGoKetQuaChinh(nhiemVu.id);

  const boPhanId = nhiemVu.boPhanQuanLyId;
  const coQuyenXem = coQuyenTaiBoPhan(QUYEN.KET_QUA_CHINH_XEM, boPhanId);
  const coQuyenLienKetOkr = coQuyenTaiBoPhan(QUYEN.NHIEM_VU_LIEN_KET_OKR, boPhanId);
  // Dialog cần tải danh sách mục tiêu nên phải có thêm quyền xem mục tiêu
  const coTheLienKet = !chiXem && coQuyenLienKetOkr && coQuyenXem && coQuyenTaiBoPhan(QUYEN.MUC_TIEU_XEM, boPhanId);
  const coTheGo = !chiXem && coQuyenLienKetOkr;
  const dsKetQua = nhiemVu.ketQuaChinh;

  const xacNhanGo = () => {
    if (canGo) goLienKet.mutate(canGo.id, { onSuccess: () => setCanGo(null) });
  };

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Kết quả chính {coQuyenXem && <span className="text-sm font-normal text-muted-foreground">({dsKetQua.length})</span>}</h3>
        {coTheLienKet && <Button type="button" variant="create" size="sm" onClick={() => setMoDialog(true)}><Plus />Liên kết kết quả</Button>}
      </div>
      {!dsKetQua.length ? (
        <Card className="p-5 text-center text-sm text-muted-foreground">{coQuyenXem ? "Chưa liên kết kết quả chính." : "Bạn không có quyền xem kết quả chính của bộ phận này."}</Card>
      ) : (
        <ul className="space-y-2">
          {dsKetQua.map((ketQua) => (
            <li key={ketQua.id}>
              <Card className="flex items-start justify-between gap-3 p-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium break-words">{ketQua.tieuDe}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">Hiện tại / mục tiêu: <span className="text-foreground">{dinhDangGiaTriTienDo(ketQua.giaTriHienTai)} / {dinhDangGiaTriTienDo(ketQua.giaTriMucTieu)}{ketQua.donViDo ? ` ${ketQua.donViDo}` : ""}</span></p>
                </div>
                {coTheGo && <Button type="button" variant="destructive" size="sm" className="shrink-0" aria-label={`Gỡ liên kết ${ketQua.tieuDe}`} onClick={() => setCanGo(ketQua)}>Gỡ</Button>}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <DialogLienKetKetQua open={moDialog && coTheLienKet} onOpenChange={setMoDialog} nhiemVuId={nhiemVu.id} boPhanQuanLyId={boPhanId} dsIdDaLienKet={dsKetQua.map((ketQua) => ketQua.id)} />
      <DialogGoLienKet open={!!canGo} tieuDe="Gỡ liên kết kết quả chính?" moTa={`Bạn có chắc muốn gỡ “${canGo?.tieuDe ?? ""}” khỏi nhiệm vụ này không? Kết quả chính vẫn còn trong mục tiêu.`} dangGo={goLienKet.isPending} onDong={() => setCanGo(null)} onXacNhan={xacNhanGo} />
    </section>
  );
}
