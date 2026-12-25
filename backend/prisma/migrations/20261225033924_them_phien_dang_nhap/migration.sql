-- CreateTable
CREATE TABLE "PhienDangNhap" (
    "id" TEXT NOT NULL,
    "nguoiDungId" TEXT NOT NULL,
    "refreshTokenHash" TEXT NOT NULL,
    "taoLuc" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dungGanNhatLuc" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "hetHanLuc" TIMESTAMP(3) NOT NULL,
    "hetHanToiDaLuc" TIMESTAMP(3) NOT NULL,
    "thuHoiLuc" TIMESTAMP(3),

    CONSTRAINT "PhienDangNhap_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PhienDangNhap_refreshTokenHash_key" ON "PhienDangNhap"("refreshTokenHash");

-- CreateIndex
CREATE INDEX "PhienDangNhap_nguoiDungId_thuHoiLuc_idx" ON "PhienDangNhap"("nguoiDungId", "thuHoiLuc");

-- CreateIndex
CREATE INDEX "PhienDangNhap_hetHanLuc_idx" ON "PhienDangNhap"("hetHanLuc");

-- AddForeignKey
ALTER TABLE "PhienDangNhap" ADD CONSTRAINT "PhienDangNhap_nguoiDungId_fkey" FOREIGN KEY ("nguoiDungId") REFERENCES "NguoiDung"("id") ON DELETE CASCADE ON UPDATE CASCADE;
