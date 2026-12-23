"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { boPhanTreeType } from "@/features/bo-phan/type/boPhan.type";
import type { CapApDungCongThuc } from "@/features/cong-thuc/type/cong-thuc-type";
import { Plus } from "lucide-react";

type Props = {
  tuKhoa: string;
  boPhanId: string;
  capApDung: CapApDungCongThuc | "";
  dsBoPhan: boPhanTreeType[];
  coQuyenTao: boolean;
  onTuKhoaChange: (value: string) => void;
  onBoPhanChange: (value: string) => void;
  onCapApDungChange: (value: CapApDungCongThuc | "") => void;
  onTao: () => void;
};

export default function ThanhCongCuCongThuc({ tuKhoa, boPhanId, capApDung, dsBoPhan, coQuyenTao, onTuKhoaChange, onBoPhanChange, onCapApDungChange, onTao }: Props) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Danh sách công thức KPI theo bộ phận</p>
        {coQuyenTao && <Button type="button" variant="create" onClick={onTao}><Plus />Thêm công thức</Button>}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <Input aria-label="Tìm công thức theo từ khóa" placeholder="Tìm theo tên hoặc biểu thức..." value={tuKhoa} onChange={(event) => onTuKhoaChange(event.target.value)} />
        <Select aria-label="Lọc theo bộ phận" value={boPhanId} onChange={(event) => onBoPhanChange(event.target.value)} className="border-input bg-background text-foreground">
          <option value="">Tất cả bộ phận</option>
          {dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}
        </Select>
        <Select aria-label="Lọc theo cấp áp dụng" value={capApDung} onChange={(event) => onCapApDungChange(event.target.value as CapApDungCongThuc | "")} className="border-input bg-background text-foreground">
          <option value="">Tất cả cấp áp dụng</option><option value="NHIEM_VU">Nhiệm vụ</option><option value="KY">Kỳ</option>
        </Select>
      </div>
    </div>
  );
}
