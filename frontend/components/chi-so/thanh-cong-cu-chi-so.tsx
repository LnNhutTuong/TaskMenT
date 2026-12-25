"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { boPhanTreeType } from "@/features/bo-phan/type/boPhan.type";
import type { NhomChiSo } from "@/features/chi-so/type/chí-so.type";
import { Plus } from "lucide-react";

type Props = {
  tuKhoa: string;
  boPhanId: string;
  nhom: NhomChiSo | "";
  dsBoPhan: boPhanTreeType[];
  coQuyenTao: boolean;
  onTuKhoaChange: (value: string) => void;
  onBoPhanChange: (value: string) => void;
  onNhomChange: (value: NhomChiSo | "") => void;
  onTao: () => void;
};

export default function ThanhCongCuChiSo({ tuKhoa, boPhanId, nhom, dsBoPhan, coQuyenTao, onTuKhoaChange, onBoPhanChange, onNhomChange, onTao }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground font-bold">
            <span className="text-red-500 px-1">*</span>
              Các chỉ số KPI này chính là <span className="underline">các biến</span> để phục vụ việc tính KPI
            <span className="text-red-500 px-1">*</span>
        </p>
        
        {coQuyenTao && <Button type="button" variant="create" onClick={onTao}><Plus />Thêm chỉ số</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Input aria-label="Tìm chỉ số theo từ khóa" placeholder="Tìm theo tên hoặc khóa..." value={tuKhoa} onChange={(event) => onTuKhoaChange(event.target.value)} />
        <Select aria-label="Lọc theo bộ phận" value={boPhanId} onChange={(event) => onBoPhanChange(event.target.value)} className="border-input bg-background text-foreground">
          <option value="">Tất cả bộ phận</option>
          {dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}
        </Select>
        <Select aria-label="Lọc theo nhóm" value={nhom} onChange={(event) => onNhomChange(event.target.value as NhomChiSo | "")} className="border-input bg-background text-foreground">
          <option value="">Tất cả nhóm</option>
          <option value="MUC_TIEU">Mục tiêu</option>
          <option value="KET_QUA">Kết quả</option>
        </Select>
      </div>
    </div>
  );
}
