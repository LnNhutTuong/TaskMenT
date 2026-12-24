import { Prisma } from '../../generated/prisma/client.js';
import {
  CAC_BUOC_MAU,
  CAC_CHUYEN_BUOC_MAU,
  QUY_TRINH_MAU_MAC_DINH,
} from '../constants/quy-trinh-mau.constants.js';

export async function saoChepQuyTrinhMauChoBoPhan(
  tx: Prisma.TransactionClient,
  boPhanId: string,
) {
  const quyTrinhDaCo = await tx.quyTrinh.findUnique({
    where: { boPhanId },
  });

  if (quyTrinhDaCo) {
    return quyTrinhDaCo;
  }

  const quyTrinhMau = await tx.quyTrinh.findFirst({
    where: { boPhanId: null },
    include: { buoc: true, chuyenBuoc: true },
  });

  const quyTrinhMoi = await tx.quyTrinh.create({
    data: {
      ten: quyTrinhMau?.ten ?? QUY_TRINH_MAU_MAC_DINH.ten,
      moTa: quyTrinhMau?.moTa ?? QUY_TRINH_MAU_MAC_DINH.moTa,
      boPhanId,
    },
  });

  const idBuocMoi = new Map<string, string>();
  const buocMau = quyTrinhMau?.buoc ?? CAC_BUOC_MAU;

  for (const buoc of buocMau) {
    const buocMoi = await tx.buocQuyTrinh.create({
      data: {
        ten: 'ma' in buoc ? buoc.ma : buoc.ten,
        nhan: 'nhan' in buoc ? buoc.nhan : buoc.ten,
        laBuocDau: buoc.laBuocDau,
        laBuocCuoi: 'laBuocCuoi' in buoc ? Boolean(buoc.laBuocCuoi) : false,
        thuTu: buoc.thuTu,
        mau: buoc.mau,
        quyTrinhId: quyTrinhMoi.id,
      },
    });

    idBuocMoi.set('id' in buoc ? buoc.id : buoc.ma, buocMoi.id);
  }

  const chuyenBuocMau = quyTrinhMau?.chuyenBuoc ?? CAC_CHUYEN_BUOC_MAU;
  const dataChuyenBuoc = chuyenBuocMau.map((chuyen) => {
    const tu = 'tuBuocId' in chuyen ? chuyen.tuBuocId : chuyen.tu;
    const den = 'denBuocId' in chuyen ? chuyen.denBuocId : chuyen.den;
    const tuBuocId = idBuocMoi.get(tu);
    const denBuocId = idBuocMoi.get(den);

    if (!tuBuocId || !denBuocId) {
      throw new Error('Dữ liệu quy trình mẫu không hợp lệ');
    }

    return {
      quyTrinhId: quyTrinhMoi.id,
      tuBuocId,
      denBuocId,
      nhan: chuyen.nhan,
    };
  });

  await tx.chuyenBuoc.createMany({ data: dataChuyenBuoc });
  return quyTrinhMoi;
}
