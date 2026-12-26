import { PrismaService } from "../../prisma/prisma.service.js";

export const kiemTraHuongGiao = async (
  boPhanQuanLyId: string,
  boPhanNhanId: string,
  prisma: PrismaService,
): Promise<boolean> => {

  if (boPhanNhanId === boPhanQuanLyId) {
    return true;
  }

  const ds = await prisma.boPhan.findMany({
    select: {
      id: true,
      boPhanChaId: true,
    },
  });

  const chaCua = new Map<string, string | null>(
    ds.map((b) => [b.id, b.boPhanChaId]),
  );

  const visited = new Set<string>();

  let cur = chaCua.get(boPhanNhanId) ?? null;

  while (cur) {
    if (visited.has(cur)) {
      return false;
    }

    visited.add(cur);

    if (cur === boPhanQuanLyId) {
      return true;
    }

    cur = chaCua.get(cur) ?? null;
  }

  return false;
};