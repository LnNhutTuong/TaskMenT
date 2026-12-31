"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { CapApDungCongThuc } from "@/features/cong-thuc/type/cong-thuc-type";

type Props = {
  tuKhoa: string;
  capApDung: CapApDungCongThuc | "";
  onTuKhoaChange: (value: string) => void;
  onCapApDungChange: (value: CapApDungCongThuc | "") => void;
};

export default function ThanhCongCuCongThuc({ tuKhoa, capApDung, onTuKhoaChange, onCapApDungChange }: Props) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Input aria-label="Tìm công thức theo từ khóa" className="min-w-48 flex-1" placeholder="Tìm theo tên hoặc biểu thức..." value={tuKhoa} onChange={(event) => onTuKhoaChange(event.target.value)} />
        <Select aria-label="Lọc theo cấp áp dụng" value={capApDung} onChange={(event) => onCapApDungChange(event.target.value as CapApDungCongThuc | "")} className="w-56 shrink-0">
          <option value="">Tất cả cấp áp dụng</option><option value="NHIEM_VU">Nhiệm vụ</option><option value="KY">Kỳ</option>
        </Select>
      </div>
    </div>
  );
}
