
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PhamViVaiTro } from '../src/generated/prisma/enums.js';

import {
  DINH_NGHIA_QUYEN,
  LOAI_VAN_BAN_BAN_DAU,
  MA_VAI_TRO_ADMIN,
  QUYEN_THEO_CAP_BAC,
  VAI_TRO_BO_PHAN,
  VAI_TRO_DE_TAI,
} from '../src/permission/constants/quyen-han.constants.js';

import {
  QUY_TRINH_MAU_MAC_DINH,
  CAC_BUOC_MAU,
  CAC_CHUYEN_BUOC_MAU,
} from '../src/quy-trinh/constants/quy-trinh-mau.constants.js';

// =============================================================================
// SEED TaskMenT
//
// Chỉ tạo:
// - ADMIN
// - Quyền hạn
// - Vai trò
// - Loại văn bản
// - Quy trình mẫu mặc định
//
// Không tạo bộ phận và người dùng khác.
//
// An toàn khi chạy lại (idempotent):
// - Quyền hạn và loại văn bản: tạo nếu chưa có.
// - Vai trò: cập nhật thông tin cơ bản, không ghi đè soLuongToiDa.
// - Gán quyền: chỉ thêm quyền còn thiếu.
// - Quy trình mẫu: chỉ tạo nếu chưa tồn tại.
//   Không ghi đè chỉnh sửa của ADMIN.
// =============================================================================

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('Cần DATABASE_URL để chạy seed');
}

// Ở production bắt buộc đặt ADMIN_EMAIL.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const ADMIN_TEN = process.env.ADMIN_TEN;

if (!ADMIN_EMAIL || !ADMIN_TEN) {
  throw new Error('Cần ADMIN_EMAIL và ADMIN_TEN để chạy seed');
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

// =============================================================================
// SEED QUYỀN HẠN
// =============================================================================

async function seedQuyenHan(): Promise<Map<string, string>> {
  const idTheoMa = new Map<string, string>();

  for (const { ma, moTa } of Object.values(DINH_NGHIA_QUYEN)) {
    const q = await prisma.quyenHan.upsert({
      where: { ma },
      update: { moTa },
      create: { ma, moTa },
    });

    idTheoMa.set(ma, q.id);
  }

  return idTheoMa;
}

// =============================================================================
// GÁN QUYỀN CHO VAI TRÒ
// =============================================================================

async function themQuyenChoVaiTro(
  vaiTroId: string,
  maQuyen: string[],
  idQuyen: Map<string, string>,
) {
  const data = maQuyen.map((ma) => {
    const quyenHanId = idQuyen.get(ma);

    if (!quyenHanId) {
      throw new Error(`Quyền ${ma} chưa có trong danh mục quyền`);
    }

    return { vaiTroId, quyenHanId };
  });

  // Chỉ thêm quyền còn thiếu, không xóa quyền ADMIN đã chỉnh.
  await prisma.vaiTroQuyenHan.createMany({
    data,
    skipDuplicates: true,
  });
}

// =============================================================================
// SEED VAI TRÒ
// =============================================================================

async function seedVaiTro(idQuyen: Map<string, string>) {
  // ADMIN
  const admin = await prisma.vaiTro.upsert({
    where: { ma: MA_VAI_TRO_ADMIN },
    update: {
      ten: 'Quản trị viên',
      phamVi: PhamViVaiTro.HE_THONG,
    },
    create: {
      ma: MA_VAI_TRO_ADMIN,
      ten: 'Quản trị viên',
      phamVi: PhamViVaiTro.HE_THONG,
    },
  });

  await themQuyenChoVaiTro(admin.id, [...idQuyen.keys()], idQuyen);

  // Vai trò theo loại bộ phận.
  for (const vt of VAI_TRO_BO_PHAN) {
    const role = await prisma.vaiTro.upsert({
      where: { ma: vt.ma },
      update: {
        ten: vt.ten,
        phamVi: PhamViVaiTro.BO_PHAN,
        loaiBoPhan: vt.loaiBoPhan,
        capBac: vt.capBac,
      },
      create: {
        ma: vt.ma,
        ten: vt.ten,
        phamVi: PhamViVaiTro.BO_PHAN,
        loaiBoPhan: vt.loaiBoPhan,
        capBac: vt.capBac,
        soLuongToiDa: vt.soLuongToiDa,
      },
    });

    await themQuyenChoVaiTro(
      role.id,
      QUYEN_THEO_CAP_BAC[vt.capBac],
      idQuyen,
    );
  }

  // Vai trò trong phạm vi đề tài/đề án.
  for (const vt of VAI_TRO_DE_TAI) {
    const role = await prisma.vaiTro.upsert({
      where: { ma: vt.ma },
      update: {
        ten: vt.ten,
        phamVi: PhamViVaiTro.DE_TAI,
      },
      create: {
        ma: vt.ma,
        ten: vt.ten,
        phamVi: PhamViVaiTro.DE_TAI,
      },
    });

    await themQuyenChoVaiTro(role.id, vt.quyen, idQuyen);
  }

  return admin.id;
}

// =============================================================================
// SEED LOẠI VĂN BẢN
// =============================================================================

async function seedLoaiVanBan() {
  for (const [i, l] of LOAI_VAN_BAN_BAN_DAU.entries()) {
    await prisma.loaiVanBan.upsert({
      where: { ma: l.ma },
      update: {},
      create: {
        ma: l.ma,
        ten: l.ten,
        thuTu: i + 1,
      },
    });
  }
}

// =============================================================================
// SEED QUY TRÌNH MẪU
// =============================================================================

async function seedQuyTrinhMau() {
  await prisma.$transaction(async (tx) => {
    // 1. Tìm quy trình mẫu mặc định.
    const quyTrinhTonTai = await tx.quyTrinh.findFirst({
      where: {
        boPhanId: null,
      },
    });

    // Đã tồn tại thì bỏ qua, không ghi đè chỉnh sửa của ADMIN.
    if (quyTrinhTonTai) {
      console.log('- Quy trình mẫu: đã tồn tại, bỏ qua');
      return;
    }

    // 2. Tạo quy trình mẫu.
    const quyTrinh = await tx.quyTrinh.create({
      data: {
        ten: QUY_TRINH_MAU_MAC_DINH.ten,
        moTa: QUY_TRINH_MAU_MAC_DINH.moTa,
        boPhanId: null,
      },
    });

    // 3. Tạo các bước và ánh xạ mã bước -> ID.
    const idTheoMa = new Map<string, string>();

    for (const buoc of CAC_BUOC_MAU) {
      const buocMoi = await tx.buocQuyTrinh.create({
        data: {
          ten: buoc.ma,
          nhan: buoc.ten,
          laBuocDau: buoc.laBuocDau,
          laBuocCuoi: 'laBuocCuoi' in buoc ? Boolean(buoc.laBuocCuoi) : false,
          thuTu: buoc.thuTu,
          mau: buoc.mau,
          quyTrinhId: quyTrinh.id,
        },
      });

      idTheoMa.set(buoc.ma, buocMoi.id);
    }

    // 4. Tạo các chuyển bước.
    const dataChuyenBuoc = CAC_CHUYEN_BUOC_MAU.map((chuyenBuoc) => {
      const tuBuocId = idTheoMa.get(chuyenBuoc.tu);
      const denBuocId = idTheoMa.get(chuyenBuoc.den);

      if (!tuBuocId || !denBuocId) {
        throw new Error(
          `Không tìm thấy bước chuyển: ${chuyenBuoc.tu} -> ${chuyenBuoc.den}`,
        );
      }

      return {
        quyTrinhId: quyTrinh.id,
        tuBuocId,
        denBuocId,
        nhan: chuyenBuoc.nhan,
      };
    });

    await tx.chuyenBuoc.createMany({
      data: dataChuyenBuoc,
    });

    console.log('- Quy trình mẫu: đã khởi tạo thành công');
  });
}

// =============================================================================
// SEED ADMIN
// =============================================================================

async function seedAdmin(adminVaiTroId: string) {
  const nguoiDung = await prisma.nguoiDung.upsert({
    where: { email: ADMIN_EMAIL },
    update: {
      deletedAt: null,
    },
    create: {
      email: ADMIN_EMAIL as string,
      ten: ADMIN_TEN as string,
    },
  });

  await prisma.nguoiDungVaiTro.createMany({
    data: [
      {
        nguoiDungId: nguoiDung.id,
        vaiTroId: adminVaiTroId,
      },
    ],
    skipDuplicates: true,
  });

  return nguoiDung;
}

// =============================================================================
// MAIN
// =============================================================================

async function main() {
  const idQuyen = await seedQuyenHan();

  const adminVaiTroId = await seedVaiTro(idQuyen);

  await seedLoaiVanBan();

  await seedQuyTrinhMau();

  const admin = await seedAdmin(adminVaiTroId);

  const [
    soQuyen,
    soVaiTro,
    soLoaiVanBan,
    soQuyTrinh,
  ] = await Promise.all([
    prisma.quyenHan.count(),
    prisma.vaiTro.count(),
    prisma.loaiVanBan.count(),
    prisma.quyTrinh.count(),
  ]);

  console.log('\nSeed xong:');
  console.log(
    `- Quyền hạn: ${soQuyen}`,
  );
  console.log(
    `- Vai trò: ${soVaiTro}`,
  );
  console.log(
    `- Loại văn bản: ${soLoaiVanBan}`,
  );
  console.log(
    `- Quy trình: ${soQuyTrinh}`,
  );
  console.log(
    `- ADMIN: ${admin.email}`,
  );
}

// =============================================================================
// EXECUTE
// =============================================================================

main()
  .catch((e) => {
    console.error('Seed thất bại:', e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
