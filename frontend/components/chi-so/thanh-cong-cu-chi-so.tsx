"use client";

import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { NhomChiSo } from "@/features/chi-so/type/chí-so.type";

type Props = {
  tuKhoa: string;
  nhom: NhomChiSo | "";
  onTuKhoaChange: (value: string) => void;
  onNhomChange: (value: NhomChiSo | "") => void;
};

export default function ThanhCongCuChiSo({ tuKhoa, nhom, onTuKhoaChange, onNhomChange }: Props) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <Input aria-label="Tìm chỉ số theo từ khóa" className="min-w-48 flex-1" placeholder="Tìm theo tên hoặc khóa..." value={tuKhoa} onChange={(event) => onTuKhoaChange(event.target.value)} />
        <Select aria-label="Lọc theo nhóm" value={nhom} onChange={(event) => onNhomChange(event.target.value as NhomChiSo | "")} className="w-44 shrink-0">
          <option value="">Tất cả nhóm</option>
          <option value="MUC_TIEU">Mục tiêu</option>
          <option value="KET_QUA">Kết quả</option>
        </Select>
      </div>
    </div>
  );
}
