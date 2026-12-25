import type { ChiSoType } from "@/features/chi-so/type/chí-so.type";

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
      const lanLap = (demNhan.get(nhanGoc) ?? 0) + 1;
      demNhan.set(nhanGoc, lanLap);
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
