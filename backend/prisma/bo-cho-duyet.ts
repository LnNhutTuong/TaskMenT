/**
 * Chạy MỘT lần: bỏ bước "Chờ duyệt" khỏi các quy trình đã có trong DB.
 *   npx tsx prisma/bo-cho-duyet.ts
 *
 * Người và nhiệm vụ đang ở "Chờ duyệt" được đưa về "Đang làm", vì chưa hề bấm Hoàn thành.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { CAC_CHUYEN_BUOC_MAU } from '../src/quy-trinh/constants/quy-trinh-mau.constants.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Cần DATABASE_URL để chạy script');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

async function main() {
  // Gồm cả quy trình mẫu (boPhanId null), vì bộ phận mới sao chép từ đó.
  const dsQuyTrinh = await prisma.quyTrinh.findMany({
    where: { buoc: { some: { ten: 'CHO_DUYET' } } },
    include: { buoc: true },
  });

  console.log(`Số quy trình còn bước Chờ duyệt: ${dsQuyTrinh.length}`);

  for (const quyTrinh of dsQuyTrinh) {
    const idTheoMa = new Map(quyTrinh.buoc.map((buoc) => [buoc.ten, buoc.id]));
    const choDuyetId = idTheoMa.get('CHO_DUYET');
    const dangLamId = idTheoMa.get('DANG_LAM');
    const hoanThanhId = idTheoMa.get('HOAN_THANH');

    if (!choDuyetId || !dangLamId || !hoanThanhId) {
      console.warn(`- Bỏ qua "${quyTrinh.ten}" (${quyTrinh.id}): thiếu bước Đang làm hoặc Hoàn thành`);
      continue;
    }

    const duongMoi = CAC_CHUYEN_BUOC_MAU.filter((c) =>
      ['Hoàn thành', 'Hoàn tác', 'Mở lại'].includes(c.nhan),
    ).flatMap(({ tu, den, nhan }) => {
      const tuBuocId = idTheoMa.get(tu);
      const denBuocId = idTheoMa.get(den);

      if (!tuBuocId || !denBuocId) return [];

      return [{ quyTrinhId: quyTrinh.id, tuBuocId, denBuocId, nhan }];
    });

    // Phải dời người và nhiệm vụ đi trước, khóa ngoại mới cho xóa bước.
    const [nguoi, nhiemVu] = await prisma.$transaction([
      prisma.nhiemVuNguoiThucHien.updateMany({
        where: { buocQuyTrinhId: choDuyetId },
        data: { buocQuyTrinhId: dangLamId },
      }),
      prisma.nhiemVu.updateMany({
        where: { buocQuyTrinhId: choDuyetId },
        data: { buocQuyTrinhId: dangLamId },
      }),
      prisma.chuyenBuoc.createMany({ data: duongMoi, skipDuplicates: true }),
      // Các đường đi và đến bước này tự xóa theo (onDelete: Cascade).
      prisma.buocQuyTrinh.delete({ where: { id: choDuyetId } }),
    ]);

    console.log(`- "${quyTrinh.ten}": dời ${nguoi.count} người, ${nhiemVu.count} nhiệm vụ về Đang làm`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
