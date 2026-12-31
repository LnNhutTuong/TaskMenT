"use client";

import DialogGoLienKet from "@/components/nhiem-vu/dialog/dialog-go-lien-ket";
import DialogLienKetVanBan from "@/components/nhiem-vu/dialog/dialog-lien-ket-van-ban";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dinhDangNgay, HienThiTrangThai } from "@/components/van-ban/quan-ly-van-ban";
import { QUYEN } from "@/constants/quyen";
import type { NhiemVuChiTietType, VanBanLienKetType } from "@/features/nhiem-vu/type/nhiem-vu.type";
import { TrangThaiVanBan } from "@/features/van-ban/type/van-ban.type";
import { useGoLienKetVanBan } from "@/hooks/use-nhiem-vu";
import { usePermission } from "@/hooks/use-permission";
import { Plus } from "lucide-react";
import { useState } from "react";

export default function MucVanBanCanCu({ nhiemVu, chiXem }: { nhiemVu: NhiemVuChiTietType; chiXem: boolean }) {
  const { coQuyenTaiBoPhan } = usePermission();
  const [moDialog, setMoDialog] = useState(false);
  const [canGo, setCanGo] = useState<VanBanLienKetType | null>(null);
  const goLienKet = useGoLienKetVanBan(nhiemVu.id);

  const coTheSua = !chiXem && coQuyenTaiBoPhan(QUYEN.NHIEM_VU_SUA, nhiemVu.boPhanQuanLyId);
  const dsVanBan = nhiemVu.vanBan;

  const xacNhanGo = () => {
    if (canGo) goLienKet.mutate(canGo.id, { onSuccess: () => setCanGo(null) });
  };

  return (
    <section className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-medium">Văn bản căn cứ <span className="text-sm font-normal text-muted-foreground">({dsVanBan.length})</span></h3>
        {coTheSua && <Button type="button" variant="create" size="sm" onClick={() => setMoDialog(true)}><Plus />Liên kết văn bản</Button>}
      </div>
      {!dsVanBan.length ? (
        <Card className="p-5 text-center text-sm text-muted-foreground">Chưa liên kết văn bản căn cứ.</Card>
      ) : (
        <ul className="space-y-2">
          {dsVanBan.map((vanBan) => (
            <li key={vanBan.id}>
              <Card className="flex items-start justify-between gap-3 p-3">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-medium break-words">{vanBan.trichYeu}</p>
                  <p className="text-xs text-muted-foreground tabular-nums">{vanBan.soHieu || "Chưa có số hiệu"} · Ban hành {dinhDangNgay(vanBan.ngayBanHanh)}</p>
                  <HienThiTrangThai trangThai={vanBan.trangThai} />
                </div>
                {/* Backend không cho gỡ văn bản đã ẩn */}
                {coTheSua && vanBan.trangThai !== TrangThaiVanBan.DA_AN && <Button type="button" variant="destructive" size="sm" className="shrink-0" aria-label={`Gỡ liên kết ${vanBan.trichYeu}`} onClick={() => setCanGo(vanBan)}>Gỡ</Button>}
              </Card>
            </li>
          ))}
        </ul>
      )}
      <DialogLienKetVanBan open={moDialog && coTheSua} onOpenChange={setMoDialog} nhiemVuId={nhiemVu.id} dsIdDaLienKet={dsVanBan.map((vanBan) => vanBan.id)} />
      <DialogGoLienKet open={!!canGo} tieuDe="Gỡ liên kết văn bản?" moTa={`Bạn có chắc muốn gỡ “${canGo?.trichYeu ?? ""}” khỏi nhiệm vụ này không? Văn bản vẫn còn trong kho văn bản.`} dangGo={goLienKet.isPending} onDong={() => setCanGo(null)} onXacNhan={xacNhanGo} />
    </section>
  );
}
