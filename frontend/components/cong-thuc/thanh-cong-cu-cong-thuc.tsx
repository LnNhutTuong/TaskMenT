"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { boPhanTreeType } from "@/features/bo-phan/type/boPhan.type";
import type { CapApDungCongThuc } from "@/features/cong-thuc/type/cong-thuc-type";

type Props = {
  tuKhoa: string;
  boPhanId: string;
  capApDung: CapApDungCongThuc | "";
  dsBoPhan: boPhanTreeType[];
  onTuKhoaChange: (value: string) => void;
  onBoPhanChange: (value: string) => void;
  onCapApDungChange: (value: CapApDungCongThuc | "") => void;
};

export default function ThanhCongCuCongThuc({ tuKhoa, boPhanId, capApDung, dsBoPhan, onTuKhoaChange, onBoPhanChange, onCapApDungChange }: Props) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Input aria-label="Tìm công thức theo từ khóa" className="min-w-48 flex-1" placeholder="Tìm theo tên hoặc biểu thức..." value={tuKhoa} onChange={(event) => onTuKhoaChange(event.target.value)} />
        <Select aria-label="Lọc theo bộ phận" value={boPhanId} onChange={(event) => onBoPhanChange(event.target.value)} className="w-56 shrink-0">
          <option value="">Tất cả bộ phận</option>
          {dsBoPhan.map((boPhan) => <option key={boPhan.id} value={boPhan.id}>{boPhan.ten}</option>)}
        </Select>
        <Select aria-label="Lọc theo cấp áp dụng" value={capApDung} onChange={(event) => onCapApDungChange(event.target.value as CapApDungCongThuc | "")} className="w-56 shrink-0">
          <option value="">Tất cả cấp áp dụng</option><option value="NHIEM_VU">Nhiệm vụ</option><option value="KY">Kỳ</option>
        </Select>
      </div>
    </div>
  );
}
