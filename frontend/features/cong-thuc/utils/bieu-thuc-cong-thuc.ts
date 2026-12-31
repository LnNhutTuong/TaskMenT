import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";
import type { CongThucType } from "@/features/cong-thuc/type/cong-thuc-type";

const nhanNhom: Record<ChiSoType["nhom"], string> = {
  MUC_TIEU: "Mục tiêu",
  KET_QUA: "Kết quả",
};

export type ChiSoBieuThuc = ChiSoType & { nhanBieuThuc: string };

export const taoChiSoBieuThuc = (dsChiSo: ChiSoType[]): ChiSoBieuThuc[] => {
  const demNhan = new Map<string, number>();

  return [...dsChiSo]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((chiSo) => {
      const nhanGoc = `${chiSo.ten} (${nhanNhom[chiSo.nhom]}${chiSo.donViDo ? `, ${chiSo.donViDo}` : ""})`;
      const khoaDem = `${chiSo.boPhanId}|${nhanGoc}`;
      const lanLap = (demNhan.get(khoaDem) ?? 0) + 1;
      demNhan.set(khoaDem, lanLap);
      return { ...chiSo, nhanBieuThuc: lanLap === 1 ? nhanGoc : `${nhanGoc} ${lanLap}` };
    });
};

export const hienThiBieuThuc = (bieuThuc: string, dsChiSo: ChiSoBieuThuc[]) => {
  const theoKhoa = new Map(dsChiSo.map((chiSo) => [chiSo.khoa, chiSo.nhanBieuThuc]));
  const hamChoPhep = new Set(["min", "max", "abs", "round", "floor", "ceil", "sqrt", "pow"]);
  const bien = bieuThuc.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) ?? [];
  if (bien.some((item) => !hamChoPhep.has(item) && !theoKhoa.has(item))) {
    return "Không thể hiển thị biểu thức KPI";
  }
  const khoa = [...theoKhoa.keys()]
    .sort((a, b) => b.length - a.length)
    .map((item) => item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (khoa.length === 0) return bieuThuc;
  const mau = new RegExp(`(^|[^A-Za-z0-9_])(${khoa.join("|")})(?=$|[^A-Za-z0-9_])`, "g");
  return bieuThuc.replace(mau, (_match, truoc: string, bien: string) => `${truoc}[[${theoKhoa.get(bien)}]]`);
};

export const luuBieuThuc = (bieuThuc: string, dsChiSo: ChiSoBieuThuc[]) => {
  const theoNhan = new Map(dsChiSo.map((chiSo) => [chiSo.nhanBieuThuc, chiSo.khoa]));
  return bieuThuc.replace(/\[\[([^\]]+)\]\]/g, (token, nhan: string) => theoNhan.get(nhan) ?? token);
};

export const nhanDienMauCongThuc = (congThuc: CongThucType, dsChiSo: ChiSoBieuThuc[]) => {
  const diem = Number(congThuc.bieuThucToiDa);
  if (!Number.isFinite(diem) || diem <= 0) return null;
  const bieuThucTyLe = (ketQua: string, mucTieu: string) => `${mucTieu} > 0 ? ${diem} * min(max(${ketQua} / ${mucTieu}, 0), 1) : 0`;
  const bieuThucDatKhongDat = (ketQua: string) => `${diem} * min(max(${ketQua}, 0), 1)`;

  for (const ketQua of dsChiSo.filter((chiSo) => chiSo.nhom === "KET_QUA")) {
    if (congThuc.bieuThuc === bieuThucDatKhongDat(ketQua.khoa)) {
      return { kieu: "DAT_KHONG_DAT" as const, ketQuaChiSoId: ketQua.id, mucTieuChiSoId: "", diemToiDa: String(diem) };
    }
    for (const mucTieu of dsChiSo.filter((chiSo) => chiSo.nhom === "MUC_TIEU")) {
      if (congThuc.bieuThuc === bieuThucTyLe(ketQua.khoa, mucTieu.khoa)) {
        return { kieu: "TY_LE_MUC_TIEU" as const, ketQuaChiSoId: ketQua.id, mucTieuChiSoId: mucTieu.id, diemToiDa: String(diem) };
      }
    }
  }
  return null;
};

export const hienThiBieuThucDoc = (bieuThuc: string, dsChiSo: ChiSoBieuThuc[]) =>
  hienThiBieuThuc(bieuThuc, dsChiSo).replace(/\[\[([^\]]+)\]\]/g, "[$1]");

export const hienThiBieuThucGon = (congThuc: CongThucType, dsChiSo: ChiSoBieuThuc[]) => {
  if (congThuc.capApDung !== "NHIEM_VU") return congThuc.bieuThuc;
  const dsChiSoBoPhan = dsChiSo.filter((chiSo) => chiSo.boPhanId === congThuc.boPhanId);
  return hienThiBieuThucDoc(congThuc.bieuThuc, dsChiSoBoPhan);
};
