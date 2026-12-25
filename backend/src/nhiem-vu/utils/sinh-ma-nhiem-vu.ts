import { Prisma } from "../../generated/prisma/client.js";


export async function sinhMaNhiemVu(
  prisma: Pick<Prisma.TransactionClient, 'nhiemVu'>,
  nam: number,
): Promise<string> {
  const tienTo = `NV-${nam}-`;

  const danhSach = await prisma.nhiemVu.findMany({
    where: {
      ma: {
        startsWith: tienTo,
      },
    },
    select: {
      ma: true,
    },
  });

  const soLonNhat = danhSach.reduce((max, { ma }) => {
    const phanSo = ma.slice(tienTo.length);

    if (!/^\d+$/.test(phanSo)) {
      return max;
    }

    const so = Number(phanSo);

    return Math.max(max, so);
  }, 0);

  return `NV-${nam}-${String(soLonNhat + 1).padStart(3, '0')}`;
}